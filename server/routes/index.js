import { Router } from 'express';
import healthRouter from './health.js';
import categoryRouter from './categories.js';
import testRouter from './tests.js';
import branchRouter from './branches.js';
import contactRouter from './contact.js';
import siteRouter from './site.js';
import adminRouter from './admin.js';
import employeeClockRouter from './employeeClock.js';
import expansionRouter from './expansion.js';
import portalRouter from './portal.js';
import chatRouter from './chat.js';

const router = Router();

router.use('/health', healthRouter);
router.use('/categories', categoryRouter);
router.use('/tests', testRouter);
router.use('/branches', branchRouter);
router.use('/contact', contactRouter);
router.use('/site', siteRouter);
router.use('/admin', adminRouter);
router.use('/portal', portalRouter);
router.use('/chat', chatRouter);
router.use('/employee/clock', employeeClockRouter);
router.use('/', expansionRouter);

export default router;
