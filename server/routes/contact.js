import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { createMessage } from '../controllers/contactController.js';

const router = Router();
const contactLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
});

router.post('/', contactLimiter, createMessage);

export default router;
