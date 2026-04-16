import express from 'express';
import { generateAIProposal, submitProposal, getMyProposals, boostProposalContent, acceptProposal, rejectProposal } from '../controllers/proposalController.js';
import { protect, freelancerOnly } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/ai-generate', protect, freelancerOnly, generateAIProposal);
router.post('/submit', protect, freelancerOnly, submitProposal);
router.get('/my-proposals', protect, freelancerOnly, getMyProposals);
router.post('/boost', protect, freelancerOnly, boostProposalContent);
router.put('/:id/accept', protect, acceptProposal);
router.put('/:id/reject', protect, rejectProposal);

export default router;
