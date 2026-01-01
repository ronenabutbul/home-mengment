// Simple OTP generator (for development)
// In production, use a proper SMS service

export function generateOTP(length: number = 6): string {
  const digits = '0123456789';
  let otp = '';
  for (let i = 0; i < length; i++) {
    otp += digits[Math.floor(Math.random() * digits.length)];
  }
  return otp;
}

// Store OTPs in memory (in production, use Redis or database)
const otpStore = new Map<string, { code: string; expiresAt: number }>();

export function storeOTP(email: string, code: string, expiresInMinutes: number = 10): void {
  const expiresAt = Date.now() + expiresInMinutes * 60 * 1000;
  otpStore.set(email, { code, expiresAt });
}

export function verifyOTP(email: string, code: string): boolean {
  const stored = otpStore.get(email);
  if (!stored) return false;
  if (Date.now() > stored.expiresAt) {
    otpStore.delete(email);
    return false;
  }
  if (stored.code !== code) return false;
  otpStore.delete(email);
  return true;
}

export function clearOTP(email: string): void {
  otpStore.delete(email);
}











