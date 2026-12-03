import { Router } from 'express';
import { getPublicSite } from '../controllers/siteController.js';

const router = Router();
router.get('/', getPublicSite);

export default router;
