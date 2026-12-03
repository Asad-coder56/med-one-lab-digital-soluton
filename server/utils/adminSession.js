import { createHash, createHmac, timingSafeEqual } from 'node:crypto';

export const ADMIN_COOKIE = 'med_one_admin';
export const ADMIN_SESSION_SECONDS = 8 * 60 * 60;

function signature(payload, secret) {
  return createHmac('sha256', secret).update(payload).digest('base64url');
}

function safeEqual(left, right) {
  const leftHash = createHash('sha256').update(left).digest();
  const rightHash = createHash('sha256').update(right).digest();
  return timingSafeEqual(leftHash, rightHash);
}

export function secureStringEqual(left, right) {
  return safeEqual(String(left), String(right));
}

export function createAdminSession(username, secret, now = Date.now()) {
  const payload = Buffer.from(JSON.stringify({
    sub: username,
    exp: Math.floor(now / 1000) + ADMIN_SESSION_SECONDS,
  })).toString('base64url');
  return `${payload}.${signature(payload, secret)}`;
}

export function verifyAdminSession(token, secret, username, now = Date.now()) {
  if (typeof token !== 'string') return false;
  const parts = token.split('.');
  if (parts.length !== 2) return false;

  const [payload, providedSignature] = parts;
  if (!safeEqual(providedSignature, signature(payload, secret))) return false;

  try {
    const session = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    return session.sub === username
      && Number.isInteger(session.exp)
      && session.exp > Math.floor(now / 1000);
  } catch {
    return false;
  }
}

export function getCookie(req, cookieName) {
  const cookieHeader = req.headers.cookie;
  if (!cookieHeader) return '';
  const cookie = cookieHeader.split(';').map((part) => part.trim())
    .find((part) => part.startsWith(`${cookieName}=`));
  if (!cookie) return '';
  try {
    return decodeURIComponent(cookie.slice(cookieName.length + 1));
  } catch {
    return '';
  }
}
