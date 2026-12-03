import { createHmac, randomInt, timingSafeEqual } from 'node:crypto';

const OTP_TTL_MS = 10 * 60 * 1000;
const MAX_ATTEMPTS = 5;
const store = new Map();

function hashOtp(userCode, otp, secret) {
  return createHmac('sha256', secret)
    .update(`${String(userCode).toUpperCase()}:${String(otp).trim()}`)
    .digest('hex');
}

export function issuePinResetOtp(userCode, secret, nowMs = Date.now()) {
  const key = String(userCode || '').trim().toUpperCase();
  const otp = String(randomInt(100000, 1000000));
  store.set(key, {
    hash: hashOtp(key, otp, secret),
    expiresAt: nowMs + OTP_TTL_MS,
    attempts: 0,
  });
  return otp;
}

export function verifyAndConsumePinResetOtp(userCode, otp, secret, nowMs = Date.now()) {
  const key = String(userCode || '').trim().toUpperCase();
  const entry = store.get(key);
  if (!entry) return { ok: false, error: 'No active reset request found. Request a new code.' };

  if (nowMs > entry.expiresAt) {
    store.delete(key);
    return { ok: false, error: 'Reset code has expired. Request a new code.' };
  }

  if (entry.attempts >= MAX_ATTEMPTS) {
    store.delete(key);
    return { ok: false, error: 'Too many invalid attempts. Request a new code.' };
  }

  const candidate = hashOtp(key, otp, secret);
  const a = Buffer.from(candidate, 'hex');
  const b = Buffer.from(entry.hash, 'hex');
  const matched = a.length === b.length && timingSafeEqual(a, b);

  if (!matched) {
    entry.attempts += 1;
    if (entry.attempts >= MAX_ATTEMPTS) {
      store.delete(key);
      return { ok: false, error: 'Too many invalid attempts. Request a new code.' };
    }
    return { ok: false, error: 'Invalid verification code.' };
  }

  store.delete(key);
  return { ok: true };
}

export function clearPinResetStore() {
  store.clear();
}
