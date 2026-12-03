import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import {
  getPublicDoctors,
  getPublicReviews,
  getSampleStatus,
  submitPublicReview,
  submitServiceRequest,
  trackAnalyticsEvent,
} from '../controllers/expansionController.js';

const router = Router();
const submitLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 25,
  standardHeaders: true,
  legacyHeaders: false,
});

router.get('/doctors', getPublicDoctors);
router.get('/reviews', getPublicReviews);
router.post('/reviews', submitLimiter, submitPublicReview);
router.get('/status/:patientCode', submitLimiter, getSampleStatus);
router.post('/requests', submitLimiter, submitServiceRequest);
router.post('/analytics/event', trackAnalyticsEvent);

export default router;
