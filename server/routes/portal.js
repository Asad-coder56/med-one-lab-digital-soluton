import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import {
  downloadLabReport,
  forgotPortalPin,
  getMyAttendance,
  getPortalOverview,
  portalLogin,
  portalLogout,
  portalSession,
  resetPortalPin,
  updatePortalRequest,
  updateReportStatus,
  uploadLabReport,
} from '../controllers/portalController.js';
import { requirePortalAuth, requireRoles } from '../middleware/requirePortalRole.js';

const router = Router();

const portalLoginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
});

router.post('/login', portalLoginLimiter, portalLogin);
router.post('/forgot-pin', portalLoginLimiter, forgotPortalPin);
router.post('/reset-pin', portalLoginLimiter, resetPortalPin);
router.post('/logout', portalLogout);

router.use(requirePortalAuth);
router.use((_req, res, next) => {
  res.setHeader('Cache-Control', 'no-store');
  next();
});

router.get('/session', portalSession);
router.get('/overview', getPortalOverview);
router.get('/my-attendance', getMyAttendance);
router.patch('/requests/:id', requireRoles('admin', 'staff', 'field_staff', 'doctor', 'digital'), updatePortalRequest);
router.post('/reports', requireRoles('admin', 'staff'), uploadLabReport);
router.patch('/reports/:id', requireRoles('admin', 'staff'), updateReportStatus);
router.get('/reports/:id/file', downloadLabReport);

export default router;
