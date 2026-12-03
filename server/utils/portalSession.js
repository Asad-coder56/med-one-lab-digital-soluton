import { createHash, createHmac, timingSafeEqual } from 'node:crypto';

export const PORTAL_COOKIE = 'med_one_portal';
export const PORTAL_SESSION_SECONDS = 12 * 60 * 60;

function signature(payload, secret) {
  return createHmac('sha256', secret).update(payload).digest('base64url');
}

function safeEqual(left, right) {
  const leftHash = createHash('sha256').update(String(left)).digest();
  const rightHash = createHash('sha256').update(String(right)).digest();
  return timingSafeEqual(leftHash, rightHash);
}

export function createPortalSession(user, secret, now = Date.now()) {
  const payload = Buffer.from(JSON.stringify({
    id: user.id,
    user_code: user.user_code,
    role: user.role,
    full_name: user.full_name,
    phone: user.phone || '',
    doctor_id: user.doctor_id || null,
    exp: Math.floor(now / 1000) + PORTAL_SESSION_SECONDS,
  })).toString('base64url');
  return `${payload}.${signature(payload, secret)}`;
}

export function verifyPortalSession(token, secret, now = Date.now()) {
  if (typeof token !== 'string' || !token) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;

  const [payload, providedSignature] = parts;
  if (!safeEqual(providedSignature, signature(payload, secret))) return null;

  try {
    const session = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (!session.role || !session.user_code || !Number.isInteger(session.exp)) return null;
    if (session.exp <= Math.floor(now / 1000)) return null;
    return session;
  } catch {
    return null;
  }
}
