import express from 'express';
import { updateProfile, getEarningsInfo, getFreelancerStats, analyzeProfileAI } from '../controllers/userController.js';
import { protect, freelancerOnly } from '../middleware/authMiddleware.js';

const router = express.Router();

router.put('/profile', protect, updateProfile);
router.get('/earnings', protect, freelancerOnly, getEarningsInfo);
router.get('/stats', protect, freelancerOnly, getFreelancerStats);
router.post('/analyze-profile', protect, freelancerOnly, analyzeProfileAI);

export default router;
