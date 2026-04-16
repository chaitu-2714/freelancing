import express from 'express';
import { addRating, getFreelancerRatings } from '../controllers/ratingController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/', protect, addRating);
router.get('/:freelancerId', getFreelancerRatings);

export default router;
