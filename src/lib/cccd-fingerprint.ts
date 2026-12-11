/**
 * Stable CCCD fingerprint for duplicate hard-block.
 * Must match SQL public.cccd_fingerprint (digits-only SHA-256 hex).
 */

export function normalizeCccdDigits(cccd: string | null | undefined): string {
  if (!cccd) return "";
  return cccd.replace(/\D/g, "");
}

/** SHA-256 hex of digits-only CCCD, or null when empty. */
export async function cccdFingerprint(
  cccd: string | null | undefined,
): Promise<string | null> {
  const digits = normalizeCccdDigits(cccd);
  if (!digits) return null;

  const data = new TextEncoder().encode(digits);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}
