import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { getSession, login, logout } from '../controllers/adminAuthController.js';
import requireAdmin from '../middleware/requireAdmin.js';
import adminContactsRouter from './adminContacts.js';
import adminEmployeesRouter from './adminEmployees.js';
import adminSiteRouter from './adminSite.js';
import adminExpansionRouter from './adminExpansion.js';
import adminUsersRouter from './adminUsers.js';
import eventsRouter from './events.js';

const router = Router();
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
});

router.post('/login', loginLimiter, login);
router.post('/logout', logout);
router.get('/session', requireAdmin, getSession);
router.use(requireAdmin);
router.use((_req, res, next) => {
  res.setHeader('Cache-Control', 'no-store');
  next();
});
router.use('/site', adminSiteRouter);
router.use('/contacts', adminContactsRouter);
router.use('/employees', adminEmployeesRouter);
router.use('/users', adminUsersRouter);
router.use('/events', eventsRouter);
router.use('/', adminExpansionRouter);

export default router;
