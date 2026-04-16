import { generateCareerInsights } from '../services/aiCareerService.js';

export const getCareerInsights = async (req, res) => {
  try {
    const insights = await generateCareerInsights(req.user._id);
    if (!insights) return res.status(404).json({ message: 'User not found or role mismatch' });
    res.json(insights);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
