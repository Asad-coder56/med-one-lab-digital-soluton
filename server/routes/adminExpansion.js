import { Router } from 'express';
import {
  adminGetTests,
  adminCreateTest,
  adminUpdateTest,
  adminDeleteTest,
  adminGetDoctors,
  adminCreateDoctor,
  adminUpdateDoctor,
  adminDeleteDoctor,
  adminGetRequests,
  adminUpdateRequestStatus,
  adminGetReviews,
  adminCreateReview,
  adminToggleReview,
  adminDeleteReview,
  adminGetAnalytics,
  adminGetChatLogs,
} from '../controllers/adminExpansionController.js';

const router = Router();

router.get('/tests', adminGetTests);
router.post('/tests', adminCreateTest);
router.patch('/tests/:id', adminUpdateTest);
router.delete('/tests/:id', adminDeleteTest);

router.get('/doctors', adminGetDoctors);
router.post('/doctors', adminCreateDoctor);
router.patch('/doctors/:id', adminUpdateDoctor);
router.delete('/doctors/:id', adminDeleteDoctor);

router.get('/requests', adminGetRequests);
router.patch('/requests/:id/status', adminUpdateRequestStatus);

router.get('/reviews', adminGetReviews);
router.post('/reviews', adminCreateReview);
router.patch('/reviews/:id', adminToggleReview);
router.delete('/reviews/:id', adminDeleteReview);

router.get('/analytics', adminGetAnalytics);
router.get('/chat-logs', adminGetChatLogs);

export default router;
