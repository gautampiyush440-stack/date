import crypto from "crypto";

export function generateOtpCode() {
  // 6-digit numeric OTP
  return String(crypto.randomInt(0, 1_000_000)).padStart(6, "0");
}

export function hashOtp(code: string) {
  return crypto.createHash("sha256").update(code).digest("hex");
}

