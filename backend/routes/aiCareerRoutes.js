import express from 'express';
import { getCareerInsights } from '../controllers/aiCareerController.js';
import { protect, freelancerOnly } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/insights', protect, freelancerOnly, getCareerInsights);

export default router;
