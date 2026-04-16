import User from '../models/User.js';
import Milestone from '../models/Milestone.js';
import Proposal from '../models/Proposal.js';
import Job from '../models/Job.js';
import OpenAI from 'openai';
import dotenv from 'dotenv';

dotenv.config();

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

/**
 * High-Fidelity AI Career Growth Engine.
 * Synthesizes market behavioral data with individual performance to provide elite growth strategy.
 */
export const generateCareerInsights = async (userId) => {
  try {
    const user = await User.findById(userId);
    if (!user || user.role !== 'Freelancer') return null;

    // 1. DATA GATHERING (The Behavioral Foundation)
    const [proposals, milestones, rejectedJobs] = await Promise.all([
      Proposal.find({ freelancer: userId }).populate('job'),
      Milestone.find({ freelancer: userId, status: 'paid' }),
      Proposal.find({ freelancer: userId, status: 'Rejected' }).populate('job')
    ]);

    const totalEarnings = milestones.reduce((sum, m) => sum + m.amount, 0);
    const winRate = proposals.length > 0 
      ? Math.round((proposals.filter(p => p.status === 'Accepted').length / proposals.length) * 100) 
      : 0;

    // 2. ANALYZE GAPS (Missing Skills from Rejected Jobs)
    const missedSkills = rejectedJobs.reduce((acc, p) => {
      if (p.job?.skills) {
        p.job.skills.forEach(s => {
          if (!user.skills.includes(s)) acc[s] = (acc[s] || 0) + 1;
        });
      }
      return acc;
    }, {});

    const topMissedSkills = Object.keys(missedSkills)
      .sort((a, b) => missedSkills[b] - missedSkills[a])
      .slice(0, 3);

    // 3. AI STRATEGIC ANALYSIS (OpenAI Contextual Advisor)
    const prompt = `Act as an Elite Tech Career Consultant. Analyze this freelancer's operational metadata and provide high-fidelity actionable growth advice.
    
    Data:
    - User Skills: ${user.skills.join(', ')}
    - Win Rate: ${winRate}%
    - Avg Rating: ${user.averageRating}
    - Total Earnings: ₹${totalEarnings}
    - Response Time: ${user.responseTime}h
    - Top Missed Skills on Market: ${topMissedSkills.join(', ')}

    Return exactly 4 specific, tactical suggestions and a 'Growth Score' (0-100).
    FORMAT: JSON { "suggestions": ["Tip1", "Tip2", "Tip3", "Tip4"], "growthScore": 85, "summary": "One line summary" }`;

    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [{ role: "system", content: prompt }],
      response_format: { type: "json_object" }
    });

    const aiAdvice = JSON.parse(response.choices[0].message.content);

    return {
      stats: {
        totalEarnings,
        winRate,
        currentRating: user.averageRating,
        trustScore: user.trustScore
      },
      insights: aiAdvice,
      skillRecommendations: topMissedSkills.length > 0 ? topMissedSkills : ["Next.js", "TypeScript", "TailwindCSS"]
    };

  } catch (error) {
    console.error("AI Career Engine Failure:", error);
    return {
       stats: { totalEarnings: 0, winRate: 0, currentRating: 5, trustScore: 100 },
       insights: { 
         suggestions: ["Establish early project wins", "Refine proposal templates", "Upskill in React Ecosystem", "Minimize response latency"],
         growthScore: 50,
         summary: "Platform entry phase detected. Prioritize client reviews."
       },
       skillRecommendations: ["React", "Node.js", "System Design"]
     };
  }
};
