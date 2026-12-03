import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { getClockStatus, punchClock } from '../controllers/employeeClockController.js';
import denyAdminClock from '../middleware/denyAdminClock.js';
import requireOfficeNetwork from '../middleware/requireOfficeNetwork.js';

const router = Router();
const clockLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => {
    const employeeId = String(req.body?.employee_id ?? '');
    const subject = /^[1-9]\d{0,9}$/.test(employeeId) ? employeeId : 'invalid';
    return `${req.officeClientIp || req.ip || 'unknown'}:${subject}`;
  },
});

router.use(requireOfficeNetwork);
router.use(denyAdminClock);
router.get('/access', (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.json({ allowed: true });
});
router.use(clockLimiter);
router.post('/status', getClockStatus);
router.post('/punch', punchClock);

export default router;
