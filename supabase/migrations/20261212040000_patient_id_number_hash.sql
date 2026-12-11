-- Hard-block duplicate CCCD via stable fingerprint (works when id_number is AES-encrypted).

CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;

-- Normalize CCCD to digits-only SHA-256 hex (matches client cccdFingerprint).
CREATE OR REPLACE FUNCTION public.cccd_fingerprint(p_cccd text)
RETURNS text
LANGUAGE sql
IMMUTABLE
SET search_path = public, extensions
AS $$
  SELECT CASE
    WHEN p_cccd IS NULL OR btrim(p_cccd) = '' THEN NULL
    WHEN regexp_replace(btrim(p_cccd), '\D', '', 'g') = '' THEN NULL
    ELSE encode(digest(regexp_replace(btrim(p_cccd), '\D', '', 'g'), 'sha256'), 'hex')
  END;
$$;

ALTER TABLE public.patient
  ADD COLUMN IF NOT EXISTS id_number_hash text;

COMMENT ON COLUMN public.patient.id_number_hash IS
  'SHA-256 hex of digits-only CCCD; used for duplicate hard-block when id_number is encrypted';

-- Backfill plaintext CCCD only (encrypted base64 tokens are left for app script).
UPDATE public.patient
SET id_number_hash = public.cccd_fingerprint(id_number)
WHERE id_number IS NOT NULL
  AND btrim(id_number) <> ''
  AND id_number ~ '^[0-9[:space:]\-]+$'
  AND id_number_hash IS NULL;

-- Keep oldest ACTIVE/UNVERIFIED row per hash; clear hash on newer duplicates so unique index can apply.
WITH ranked AS (
  SELECT
    id,
    ROW_NUMBER() OVER (
      PARTITION BY id_number_hash
      ORDER BY created_at ASC NULLS LAST, id ASC
    ) AS rn
  FROM public.patient
  WHERE id_number_hash IS NOT NULL
    AND status IN ('ACTIVE', 'UNVERIFIED')
)
UPDATE public.patient p
SET id_number_hash = NULL
FROM ranked r
WHERE p.id = r.id
  AND r.rn > 1;

CREATE UNIQUE INDEX IF NOT EXISTS uq_patient_id_number_hash_active
  ON public.patient (id_number_hash)
  WHERE id_number_hash IS NOT NULL
    AND status IN ('ACTIVE', 'UNVERIFIED');

-- Auto-set hash from plaintext id_number when client omits it.
CREATE OR REPLACE FUNCTION public.patient_sync_id_number_hash()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, extensions
AS $$
BEGIN
  IF NEW.id_number IS NULL OR btrim(NEW.id_number) = '' THEN
    NEW.id_number_hash := NULL;
    RETURN NEW;
  END IF;

  -- Prefer explicit client hash; otherwise derive from plaintext CCCD only.
  IF NEW.id_number_hash IS NULL AND NEW.id_number ~ '^[0-9[:space:]\-]+$' THEN
    NEW.id_number_hash := public.cccd_fingerprint(NEW.id_number);
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_patient_sync_id_number_hash ON public.patient;
CREATE TRIGGER trg_patient_sync_id_number_hash
  BEFORE INSERT OR UPDATE OF id_number, id_number_hash
  ON public.patient
  FOR EACH ROW
  EXECUTE FUNCTION public.patient_sync_id_number_hash();

-- Dedup RPC: match on fingerprint (and plaintext fallback for not-yet-hashed rows).
CREATE OR REPLACE FUNCTION public.check_patient_duplicate(
  p_cccd            text    DEFAULT NULL,
  p_phone           text    DEFAULT NULL,
  p_name            text    DEFAULT NULL,
  p_dob             text    DEFAULT NULL,
  p_exclude_user_id uuid    DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_cccd_id      uuid;
  v_phone_id     uuid;
  v_name_dob_id  uuid;
  v_hash         text;
BEGIN
  IF p_cccd IS NOT NULL AND btrim(p_cccd) <> '' THEN
    v_hash := public.cccd_fingerprint(p_cccd);

    IF v_hash IS NOT NULL THEN
      SELECT id INTO v_cccd_id
      FROM public.patient
      WHERE id_number_hash = v_hash
        AND status IN ('ACTIVE', 'UNVERIFIED')
        AND (p_exclude_user_id IS NULL OR user_id IS DISTINCT FROM p_exclude_user_id)
      LIMIT 1;
    END IF;

    -- Fallback: plaintext id_number not yet fingerprinted
    IF v_cccd_id IS NULL THEN
      SELECT id INTO v_cccd_id
      FROM public.patient
      WHERE id_number_hash IS NULL
        AND id_number = btrim(p_cccd)
        AND status IN ('ACTIVE', 'UNVERIFIED')
        AND (p_exclude_user_id IS NULL OR user_id IS DISTINCT FROM p_exclude_user_id)
      LIMIT 1;
    END IF;
  END IF;

  IF p_phone IS NOT NULL AND btrim(p_phone) <> '' THEN
    SELECT id INTO v_phone_id
    FROM public.patient
    WHERE normalize_phone(phone_number) = normalize_phone(p_phone)
      AND status IN ('ACTIVE', 'UNVERIFIED')
      AND (p_exclude_user_id IS NULL OR user_id IS DISTINCT FROM p_exclude_user_id)
    LIMIT 1;
  END IF;

  IF p_name IS NOT NULL AND btrim(p_name) <> ''
     AND p_dob IS NOT NULL AND btrim(p_dob) <> '' THEN
    SELECT id INTO v_name_dob_id
    FROM public.patient
    WHERE normalize_name(legal_first_name || ' ' || legal_last_name) = normalize_name(p_name)
      AND date_of_birth = p_dob::date
      AND status IN ('ACTIVE', 'UNVERIFIED')
      AND (p_exclude_user_id IS NULL OR user_id IS DISTINCT FROM p_exclude_user_id)
    LIMIT 1;
  END IF;

  RETURN jsonb_build_object(
    'cccd_match',     v_cccd_id,
    'phone_match',    v_phone_id,
    'name_dob_match', v_name_dob_id
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.check_patient_duplicate TO authenticated;
GRANT EXECUTE ON FUNCTION public.cccd_fingerprint(text) TO authenticated;

-- staff_create_patient_profile: compute hash + hard reject duplicates
CREATE OR REPLACE FUNCTION public.staff_create_patient_profile(
  p_legal_first_name TEXT,
  p_legal_last_name  TEXT,
  p_phone_number     TEXT DEFAULT NULL,
  p_date_of_birth    DATE DEFAULT NULL,
  p_id_number        TEXT DEFAULT NULL
) RETURNS UUID LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_profile_id UUID;
  v_actor_id   UUID;
  v_actor_role TEXT;
  v_hash       TEXT;
BEGIN
  v_actor_id := auth.uid();

  SELECT role INTO v_actor_role
    FROM public.user_profiles
   WHERE user_id = v_actor_id;

  IF v_actor_role IS NULL
     OR (
       v_actor_role NOT IN ('admin', 'doctor', 'nurse')
       AND NOT public.user_can_edit_provider_patients()
     ) THEN
    RAISE EXCEPTION 'FORBIDDEN' USING errcode = 'P0001';
  END IF;

  IF v_actor_role NOT IN ('patient', 'doctor', 'nurse', 'admin') THEN
    v_actor_role := 'admin';
  END IF;

  v_hash := public.cccd_fingerprint(p_id_number);
  IF v_hash IS NOT NULL AND EXISTS (
    SELECT 1 FROM public.patient
    WHERE id_number_hash = v_hash
      AND status IN ('ACTIVE', 'UNVERIFIED')
  ) THEN
    RAISE EXCEPTION 'DUPLICATE_CCCD' USING errcode = 'P0001';
  END IF;

  INSERT INTO public.patient (
    user_id, legal_first_name, legal_last_name,
    phone_number, date_of_birth, id_number, id_number_hash, submitted_at,
    created_by, created_by_role, status
  ) VALUES (
    NULL, p_legal_first_name, p_legal_last_name,
    p_phone_number, p_date_of_birth, p_id_number, v_hash, NOW(),
    v_actor_id, v_actor_role, 'ACTIVE'
  )
  RETURNING id INTO v_profile_id;

  RETURN v_profile_id;
END;
$$;

GRANT EXECUTE ON FUNCTION public.staff_create_patient_profile TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_insert_patient_profile(
  p_user_id          UUID,
  p_legal_first_name TEXT,
  p_legal_last_name  TEXT,
  p_phone_number     TEXT DEFAULT NULL,
  p_date_of_birth    DATE DEFAULT NULL,
  p_id_number        TEXT DEFAULT NULL
) RETURNS UUID LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_profile_id UUID;
  v_actor_id   UUID;
  v_actor_role TEXT;
  v_hash       TEXT;
BEGIN
  v_actor_id := auth.uid();

  SELECT role INTO v_actor_role
    FROM public.user_profiles
   WHERE user_id = v_actor_id;

  IF v_actor_role IS NULL
     OR (
       v_actor_role NOT IN ('admin', 'doctor', 'nurse')
       AND NOT public.user_can_edit_provider_patients()
     ) THEN
    RAISE EXCEPTION 'FORBIDDEN' USING errcode = 'P0001';
  END IF;

  IF v_actor_role NOT IN ('patient', 'doctor', 'nurse', 'admin') THEN
    v_actor_role := 'admin';
  END IF;

  v_hash := public.cccd_fingerprint(p_id_number);
  IF v_hash IS NOT NULL AND EXISTS (
    SELECT 1 FROM public.patient
    WHERE id_number_hash = v_hash
      AND status IN ('ACTIVE', 'UNVERIFIED')
      AND user_id IS DISTINCT FROM p_user_id
  ) THEN
    RAISE EXCEPTION 'DUPLICATE_CCCD' USING errcode = 'P0001';
  END IF;

  INSERT INTO public.patient (
    user_id, legal_first_name, legal_last_name,
    phone_number, date_of_birth, id_number, id_number_hash,
    submitted_at, created_by, created_by_role, status
  ) VALUES (
    p_user_id, p_legal_first_name, p_legal_last_name,
    p_phone_number, p_date_of_birth, p_id_number, v_hash,
    NOW(), v_actor_id, v_actor_role, 'ACTIVE'
  )
  ON CONFLICT (user_id) DO UPDATE
    SET legal_first_name = EXCLUDED.legal_first_name,
        legal_last_name  = EXCLUDED.legal_last_name,
        phone_number     = COALESCE(EXCLUDED.phone_number, public.patient.phone_number),
        date_of_birth    = COALESCE(EXCLUDED.date_of_birth, public.patient.date_of_birth),
        id_number        = COALESCE(EXCLUDED.id_number, public.patient.id_number),
        id_number_hash   = COALESCE(EXCLUDED.id_number_hash, public.patient.id_number_hash),
        submitted_at     = COALESCE(public.patient.submitted_at, NOW())
  RETURNING id INTO v_profile_id;

  RETURN v_profile_id;
END;
$$;

GRANT EXECUTE ON FUNCTION public.admin_insert_patient_profile TO authenticated;
