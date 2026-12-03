import { Router } from 'express';
import { getTest, listTests } from '../controllers/testController.js';

const router = Router();
router.get('/', listTests);
router.get('/:id', getTest);

export default router;
