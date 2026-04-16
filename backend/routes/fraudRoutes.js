import express from 'express';
import { detectFraud, getFreelancerFraudScore } from '../controllers/fraudController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/:jobId/:freelancerId', protect, detectFraud);
router.get('/user/:userId', protect, getFreelancerFraudScore);

export default router;
