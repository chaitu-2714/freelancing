import express from 'express';
import { createMilestone, getJobMilestones, updateMilestoneStatus, payMilestone, verifyPayment } from '../controllers/milestoneController.js';
import { protect, freelancerOnly, clientOnly } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/', protect, clientOnly, createMilestone);
router.get('/:jobId', protect, getJobMilestones);
router.put('/:id/status', protect, updateMilestoneStatus);
router.post('/:id/pay', protect, clientOnly, payMilestone);
router.post('/verify', protect, verifyPayment);

export default router;
