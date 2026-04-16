import express from 'express';
import { getJobs, getMyJobs, createJob, improveJobDesc, getRecommendedJobs } from '../controllers/jobController.js';
import { protect, clientOnly, freelancerOnly } from '../middleware/authMiddleware.js';

const router = express.Router();

router.route('/')
  .get(getJobs)
  .post(protect, clientOnly, createJob);

router.get('/all', getJobs);
router.get('/my-jobs', protect, clientOnly, getMyJobs);
router.get('/recommended', protect, freelancerOnly, getRecommendedJobs);
router.post('/improve', protect, clientOnly, improveJobDesc);

export default router;
