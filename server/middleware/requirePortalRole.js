import { getAdminCredentials } from '../config/admin.js';
import { ADMIN_COOKIE, getCookie, verifyAdminSession } from '../utils/adminSession.js';
import { PORTAL_COOKIE, verifyPortalSession } from '../utils/portalSession.js';

export function requirePortalAuth(req, res, next) {
  try {
    const admin = getAdminCredentials();
    const portalToken = getCookie(req, PORTAL_COOKIE);
    const session = verifyPortalSession(portalToken, admin.sessionSecret);
    if (session) {
      req.portalUser = session;
      return next();
    }

    const adminToken = getCookie(req, ADMIN_COOKIE);
    if (verifyAdminSession(adminToken, admin.sessionSecret, admin.username)) {
      req.portalUser = {
        id: 0,
        user_code: admin.username.toUpperCase(),
        role: 'admin',
        full_name: 'Administrator',
        phone: '',
        doctor_id: null,
      };
      return next();
    }

    return res.status(401).json({ error: 'Portal login required' });
  } catch (error) {
    next(error);
  }
}

export function requireRoles(...roles) {
  return (req, res, next) => {
    if (!req.portalUser) {
      return res.status(401).json({ error: 'Portal login required' });
    }
    if (!roles.includes(req.portalUser.role)) {
      return res.status(403).json({ error: 'Access denied for your role' });
    }
    next();
  };
}
