import User from '../models/User.js';
import { analyzeProfile } from '../services/aiService.js';

export const updateProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (user) {
      user.name = req.body.name || user.name;
      user.phoneNumber = req.body.phoneNumber || user.phoneNumber;
      
      // Update skills (if provided as a comma-separated string, convert to array)
      if (req.body.skills) {
        user.skills = Array.isArray(req.body.skills) ? req.body.skills : req.body.skills.split(',').map(s => s.trim());
      }
      
      if (req.body.portfolioLinks) {
        user.portfolioLinks = Array.isArray(req.body.portfolioLinks) ? req.body.portfolioLinks : req.body.portfolioLinks.split(',').map(s => s.trim());
      }
      
      const updatedUser = await user.save();
      res.json(updatedUser);
    } else {
      res.status(404).json({ message: 'User not found' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getEarningsInfo = async (req, res) => {
  try {
    // Mock earnings calculation for the platform based on Completed Jobs
    const user = await User.findById(req.user._id);
    const earnings = user.completedJobs * 500; // Mock average 500 per job
    res.json({
      totalEarnings: earnings,
      completedProjects: user.completedJobs,
      pendingPayments: 0
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
export const getFreelancerStats = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    
    // Performance Score: (Rating * 20) + (CompletionRate * 0.5) - (ResponseTime * 0.1)
    const score = (user.averageRating * 20) + (user.completionRate * 0.5) - (user.responseTime * 0.1);
    
    // Ranking: For simplicity, rank based on score within the platform
    const topPerformers = await User.find({ role: 'Freelancer' }).lean();
    const rankedList = topPerformers
      .map(u => ({ ...u, score: (u.averageRating * 20) + (u.completionRate * 0.5) - (u.responseTime * 0.1) }))
      .sort((a, b) => b.score - a.score);
    
    const currentRank = rankedList.findIndex(u => u._id.toString() === user._id.toString()) + 1;

    res.json({
      performanceScore: Math.round(score),
      rank: currentRank,
      totalFreelancers: rankedList.length,
      completionRate: user.completionRate,
      responseTime: user.responseTime,
      completedJobs: user.completedJobs
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const analyzeProfileAI = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    const analysis = await analyzeProfile(user.skills, user.portfolioLinks);
    res.json({ analysis });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
