import User from '../models/User.js';
import Proposal from '../models/Proposal.js';

/**
 * High-Fidelity Fraud Risk Scoring Algorithm.
 * Calibrates Risk Score (0-100) based on behavioral and platform performance data.
 */
export const calculateFraudScore = async (userId) => {
  try {
    const user = await User.findById(userId);
    if (!user || user.role !== 'Freelancer') return 0;

    let score = 0;

    // 1. PERFORMANCE LENS (Rating & Completion)
    // - Low rating (below 2.0) is a severe performance/credibility risk.
    if (user.averageRating > 0 && user.averageRating < 2) {
      score += 30;
    }

    // - Low completion rate (under 50%) suggests project abandonment or low reliability.
    if (user.completionRate < 50) {
      score += 30;
    }

    // 2. MARKET BEHAVIOR LENS (Application Success)
    // - High rejection volume might indicate spam or low-bandwidth application strategy.
    const [totalBids, rejectedBids] = await Promise.all([
      Proposal.countDocuments({ freelancer: userId }),
      Proposal.countDocuments({ freelancer: userId, status: 'Rejected' })
    ]);

    const rejectionRate = totalBids > 0 ? (rejectedBids / totalBids) * 100 : 0;
    if (rejectionRate > 70 && totalBids > 5) {
      score += 20;
    }

    // 3. AI TRUST LENS (TrustScore Degradation)
    // - Built-in platform trustScore maps negative signals into the fraud score.
    if (user.trustScore < 70) {
       score += 20;
    }

    // Clamp score at the 0-100 boundary
    const finalScore = Math.min(100, Math.max(0, score));
    
    // Sync to user model for persistent trust tracking
    user.fraudScore = finalScore;
    await user.save();

    return {
      score: finalScore,
      level: finalScore > 60 ? 'High' : finalScore > 30 ? 'Medium' : 'Low',
      rejectionRate: `${Math.round(rejectionRate)}%`,
      completionRate: `${user.completionRate}%`
    };
  } catch (error) {
    console.error("Neural Fraud Processing Failed:", error);
    return { score: 10, level: 'Low' };
  }
};
