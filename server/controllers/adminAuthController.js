import { getAdminCredentials } from '../config/admin.js';
import asyncHandler from '../middleware/asyncHandler.js';
import {
  ADMIN_COOKIE,
  ADMIN_SESSION_SECONDS,
  createAdminSession,
  secureStringEqual,
} from '../utils/adminSession.js';

function sessionCookie(token) {
  return [
    `${ADMIN_COOKIE}=${encodeURIComponent(token)}`,
    'HttpOnly',
    'SameSite=Lax',
    'Path=/',
    `Max-Age=${ADMIN_SESSION_SECONDS}`,
    ...(process.env.NODE_ENV === 'production' ? ['Secure'] : []),
  ].join('; ');
}

export const login = asyncHandler(async (req, res) => {
  const admin = getAdminCredentials();
  const { username, password } = req.body || {};
  if (typeof username !== 'string' || typeof password !== 'string'
    || !secureStringEqual(username, admin.username)
    || !secureStringEqual(password, admin.password)) {
    return res.status(401).json({ error: 'Invalid username or password' });
  }

  const token = createAdminSession(admin.username, admin.sessionSecret);
  res.setHeader('Set-Cookie', sessionCookie(token));
  res.setHeader('Cache-Control', 'no-store');
  res.json({ username: admin.username });
});

export const logout = (_req, res) => {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  res.setHeader(
    'Set-Cookie',
    `${ADMIN_COOKIE}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0${secure}`
  );
  res.status(204).end();
};

export const getSession = (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.json({ username: req.admin.username });
};
