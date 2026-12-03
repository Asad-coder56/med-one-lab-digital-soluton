import { getAdminCredentials } from '../config/admin.js';
import { ADMIN_COOKIE, getCookie, verifyAdminSession } from '../utils/adminSession.js';

export default function denyAdminClock(req, res, next) {
  try {
    const admin = getAdminCredentials();
    const token = getCookie(req, ADMIN_COOKIE);
    if (verifyAdminSession(token, admin.sessionSecret, admin.username)) {
      return res.status(403).json({ error: 'An active admin session cannot use the employee clock. Sign out of the admin account first.' });
    }
    next();
  } catch (error) {
    next(error);
  }
}
