import { Router } from 'express';
import {
  addService,
  getAdminSite,
  saveService,
  saveSiteSettings,
} from '../controllers/siteController.js';

const router = Router();
router.get('/', getAdminSite);
router.put('/', saveSiteSettings);
router.post('/services', addService);
router.put('/services/:id', saveService);

export default router;
