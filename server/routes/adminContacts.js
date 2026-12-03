import { Router } from 'express';
import { listContactMessages } from '../controllers/adminContactController.js';

const router = Router();
router.get('/', listContactMessages);

export default router;
