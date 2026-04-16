import User from '../models/User.js';
import Proposal from '../models/Proposal.js';
import Message from '../models/Message.js';
import { analyzeFraudRisk } from '../services/aiService.js';
import { calculateFraudScore } from '../services/fraudDetection.js';

export const detectFraud = async (req, res) => {
  try {
    const { freelancerId, jobId } = req.params;
    
    const [freelancer, proposal, chatRoomId] = await Promise.all([
      User.findById(freelancerId),
      Proposal.findOne({ job: jobId, freelancer: freelancerId }),
      `comms_${jobId}_${freelancerId}`
    ]);

    const chatHistory = await Message.find({ chatRoomId }).sort({ createdAt: -1 }).limit(10).lean();
    
    // AI Content-Aware Analysis
    const analysis = await analyzeFraudRisk(proposal, freelancer, chatHistory);
    
    // Behavioral Matrix Score
    const behavioral = await calculateFraudScore(freelancerId);
    
    // Hybrid Strategy: Maximize weighted risk indicators
    const finalScore = Math.max(analysis.score, behavioral.score);
    const finalLevel = finalScore > 60 ? 'High' : finalScore > 30 ? 'Medium' : 'Low';
    
    res.json({
      score: finalScore,
      level: finalLevel,
      aiAnalysis: analysis.rationale,
      metrics: {
        rejectionRate: behavioral.rejectionRate,
        completionRate: behavioral.completionRate
      }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getFreelancerFraudScore = async (req, res) => {
  try {
    const { userId } = req.params;
    const result = await calculateFraudScore(userId);
    res.json(result);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
