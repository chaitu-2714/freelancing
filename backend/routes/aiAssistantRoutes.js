import express from 'express';
import { suggestProfessionalReply } from '../services/aiService.js';
import Job from '../models/Job.js';
import Message from '../models/Message.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/suggest-reply', protect, async (req, res) => {
  try {
    const { draft, jobId } = req.body;
    
    // Fetch context
    const [job, history] = await Promise.all([
      Job.findById(jobId).lean(),
      Message.find({ job: jobId }).sort({ createdAt: -1 }).limit(10).lean()
    ]);
    
    const reply = await suggestProfessionalReply(draft, history.reverse(), job?.description || '');
    res.json({ reply });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;
