import express from 'express';
import { getContract, signContract } from '../controllers/contractController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/:id', protect, getContract);
router.post('/sign', protect, signContract);

export default router;
