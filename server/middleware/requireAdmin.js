import { getAdminCredentials } from '../config/admin.js';
import { ADMIN_COOKIE, getCookie, verifyAdminSession } from '../utils/adminSession.js';

export default function requireAdmin(req, res, next) {
  try {
    const admin = getAdminCredentials();
    const token = getCookie(req, ADMIN_COOKIE);
    if (!verifyAdminSession(token, admin.sessionSecret, admin.username)) {
      return res.status(401).json({ error: 'Admin login required' });
    }
    req.admin = { username: admin.username };
    next();
  } catch (error) {
    next(error);
  }
}
