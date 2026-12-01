/**
 * Documents the profile OTP Redis key contract:
 * send cooldown and failed-attempt lock must NOT share a key,
 * otherwise verify within the first 60s after send is falsely locked.
 */
import { describe, expect, it } from "vitest";

const PROFILE_OTP_LOCK_PREFIX = "profile_otp_lock:";
const PROFILE_OTP_COOLDOWN_PREFIX = "profile_otp_cooldown:";

function profileOtpLockKey(email: string): string {
  return `${PROFILE_OTP_LOCK_PREFIX}${email.toLowerCase()}`;
}

function profileOtpCooldownKey(email: string): string {
  return `${PROFILE_OTP_COOLDOWN_PREFIX}${email.toLowerCase()}`;
}

describe("profile OTP redis keys", () => {
  it("uses distinct keys for cooldown vs lock", () => {
    const email = "Patient@Example.com";
    expect(profileOtpCooldownKey(email)).toBe("profile_otp_cooldown:patient@example.com");
    expect(profileOtpLockKey(email)).toBe("profile_otp_lock:patient@example.com");
    expect(profileOtpCooldownKey(email)).not.toBe(profileOtpLockKey(email));
  });
});
