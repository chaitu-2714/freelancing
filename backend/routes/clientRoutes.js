import express from 'express';
import { getClientJobsWithProposals, acceptProposal } from '../controllers/clientController.js';
import { protect, clientOnly } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/jobs/applicants', protect, clientOnly, getClientJobsWithProposals);
router.post('/proposals/accept', protect, clientOnly, acceptProposal);

export default router;
