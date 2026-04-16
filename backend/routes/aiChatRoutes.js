import express from 'express';
import { generateGeneralResponse } from '../services/aiService.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/', protect, async (req, res) => {
  try {
    const { message, history } = req.body;
    
    if (!message) {
      return res.status(400).json({ message: 'Message is required' });
    }

    const response = await generateGeneralResponse(message, history || []);
    res.json({ response });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;
