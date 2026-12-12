import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { cccdFingerprint, normalizeCccdDigits } from "@/lib/cccd-fingerprint";
import { mapAdminError } from "@/lib/admin-appointment-api";

describe("cccdFingerprint", () => {
  it("normalizes to digits only", () => {
    expect(normalizeCccdDigits("079-090-123456")).toBe("079090123456");
    expect(normalizeCccdDigits(" 079090123456 ")).toBe("079090123456");
    expect(normalizeCccdDigits(null)).toBe("");
  });

  it("matches Node SHA-256 of digits (same as SQL cccd_fingerprint)", async () => {
    const cccd = "079090123456";
    const expected = createHash("sha256").update(cccd, "utf8").digest("hex");
    await expect(cccdFingerprint(cccd)).resolves.toBe(expected);
    await expect(cccdFingerprint("079-090-123456")).resolves.toBe(expected);
  });

  it("returns null for empty input", async () => {
    await expect(cccdFingerprint("")).resolves.toBeNull();
    await expect(cccdFingerprint("---")).resolves.toBeNull();
    await expect(cccdFingerprint(null)).resolves.toBeNull();
  });
});

describe("mapAdminError DUPLICATE_CCCD", () => {
  it("maps DUPLICATE_CCCD and unique index name", () => {
    expect(mapAdminError("DUPLICATE_CCCD")).toBe(
      "Trùng số CCCD — không thể tạo hồ sơ mới.",
    );
    expect(
      mapAdminError(
        'duplicate key value violates unique constraint "uq_patient_id_number_hash_active"',
      ),
    ).toBe("Trùng số CCCD — không thể tạo hồ sơ mới.");
  });
});
