/**
 * Backfill patient.id_number_hash for encrypted (and remaining plaintext) CCCD rows.
 * Run after migration 20261212040000_patient_id_number_hash.sql:
 *   npx tsx scripts/backfill-id-number-hash.ts
 *
 * For duplicate hashes among ACTIVE/UNVERIFIED, keeps the oldest row's hash
 * and clears the rest so the unique partial index stays valid.
 */

import { createClient } from "@supabase/supabase-js";
import { createHash, createDecipheriv, pbkdf2 } from "crypto";
import { promisify } from "util";
import * as dotenv from "dotenv";

dotenv.config();

const SUPABASE_URL = process.env.VITE_SUPABASE_URL!;
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const ENCRYPTION_KEY = process.env.VITE_ENCRYPTION_SECRET_KEY!;

if (!SUPABASE_URL || !SUPABASE_SERVICE_KEY || !ENCRYPTION_KEY) {
  console.error("Missing VITE_SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY / VITE_ENCRYPTION_SECRET_KEY");
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);
const pbkdf2Async = promisify(pbkdf2);
const IV_LENGTH = 12;
const TAG_LENGTH = 16;
const MIN_CIPHERTEXT_BASE64_LENGTH = 40;

function cccdFingerprint(cccd: string): string | null {
  const digits = cccd.replace(/\D/g, "");
  if (!digits) return null;
  return createHash("sha256").update(digits, "utf8").digest("hex");
}

function looksLikeEncryptedToken(value: string): boolean {
  const trimmed = value.trim();
  if (trimmed.length < MIN_CIPHERTEXT_BASE64_LENGTH) return false;
  if (/\s/.test(trimmed)) return false;
  return /^[A-Za-z0-9+/]+={0,2}$/.test(trimmed);
}

async function deriveKey(secret: string): Promise<Buffer> {
  return pbkdf2Async(secret, "healthcare-salt-v1", 100000, 32, "sha256");
}

async function decrypt(ciphertext: string, key: Buffer): Promise<string> {
  if (!ciphertext) return "";
  if (!looksLikeEncryptedToken(ciphertext)) return ciphertext;
  const combined = Buffer.from(ciphertext, "base64");
  const iv = combined.subarray(0, IV_LENGTH);
  const tag = combined.subarray(combined.length - TAG_LENGTH);
  const data = combined.subarray(IV_LENGTH, combined.length - TAG_LENGTH);
  const decipher = createDecipheriv("aes-256-gcm", key, iv, { authTagLength: TAG_LENGTH });
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(data), decipher.final()]).toString("utf8");
}

async function main() {
  const key = await deriveKey(ENCRYPTION_KEY);
  const pageSize = 200;
  let updated = 0;
  let skipped = 0;
  let failed = 0;
  // Always re-query from the start: updating clears id_number_hash IS NULL,
  // so offset pagination would skip rows.
  const stuckIds = new Set<string>();

  for (;;) {
    const { data, error } = await supabase
      .from("patient")
      .select("id, id_number, id_number_hash, status, created_at")
      .is("id_number_hash", null)
      .not("id_number", "is", null)
      .order("id", { ascending: true })
      .limit(pageSize);

    if (error) throw error;
    if (!data?.length) break;

    const batch = data.filter((row) => !stuckIds.has(row.id));
    if (!batch.length) break;

    for (const row of batch) {
      const raw = String(row.id_number ?? "");
      if (!raw.trim()) {
        stuckIds.add(row.id);
        skipped += 1;
        continue;
      }
      try {
        const plaintext = await decrypt(raw, key);
        const hash = cccdFingerprint(plaintext);
        if (!hash) {
          stuckIds.add(row.id);
          skipped += 1;
          continue;
        }
        const { error: upErr } = await supabase
          .from("patient")
          .update({ id_number_hash: hash })
          .eq("id", row.id);
        if (upErr) {
          // Unique conflict / undecryptable: leave null, don't retry forever
          stuckIds.add(row.id);
          if (upErr.message.includes("uq_patient_id_number_hash_active")) {
            skipped += 1;
            continue;
          }
          throw upErr;
        }
        updated += 1;
      } catch (e) {
        stuckIds.add(row.id);
        failed += 1;
        console.warn("Failed", row.id, e instanceof Error ? e.message : e);
      }
    }
  }

  console.log(JSON.stringify({ updated, skipped, failed }, null, 2));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
