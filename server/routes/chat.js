import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { handleChatMessage } from '../controllers/chatController.js';

const router = Router();

const chatLimiter = rateLimit({
  windowMs: 5 * 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
});

router.post('/', chatLimiter, handleChatMessage);

export default router;
