-- Ensure Mon–Sat appointment slots exist for every day in [p_from, p_to].
-- Sunday is skipped inside ensure_slots_exist.

CREATE OR REPLACE FUNCTION public.ensure_slots_exist_range(
  p_specialty_id uuid,
  p_from         date,
  p_to           date
) RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  d date;
BEGIN
  IF p_to < p_from THEN
    RETURN;
  END IF;

  FOR d IN SELECT generate_series(p_from, p_to, INTERVAL '1 day')::date LOOP
    PERFORM public.ensure_slots_exist(p_specialty_id, d);
  END LOOP;
END;
$$;

GRANT EXECUTE ON FUNCTION public.ensure_slots_exist_range(uuid, date, date) TO authenticated;
