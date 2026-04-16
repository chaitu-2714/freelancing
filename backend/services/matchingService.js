import User from '../models/User.js';
import Job from '../models/Job.js';
import OpenAI from 'openai';
import dotenv from 'dotenv';

dotenv.config();

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

/**
 * High-Fidelity Skill Matching Engine.
 * Calibrates project/freelancer alignment using set intersection and AI contextual analysis.
 */
export const calculateJobMatch = async (userId) => {
  try {
    const user = await User.findById(userId);
    if (!user || user.role !== 'Freelancer') return [];

    const jobs = await Job.find({ status: 'Open' }).lean();
    const userSkills = new Set(user.skills.map(s => s.toLowerCase().trim()));

    const matches = jobs.map(job => {
      const jobSkills = job.skills.map(s => s.toLowerCase().trim());
      const matchingSkills = jobSkills.filter(s => userSkills.has(s));
      
      // Basic Intersection Score
      let score = jobSkills.length > 0 
        ? Math.round((matchingSkills.length / jobSkills.length) * 100) 
        : 0;

      // Bonus point for Category match
      if (user.skills.some(s => job.category.toLowerCase().includes(s.toLowerCase()))) {
        score = Math.min(100, score + 10);
      }

      return {
        ...job,
        matchScore: score,
        sharedSkills: matchingSkills
      };
    });

    // Sort by elite-level relevance
    return matches.sort((a, b) => b.matchScore - a.matchScore).slice(0, 8);
  } catch (error) {
    console.error("Neural Matching Engine Failure:", error);
    return [];
  }
};

/**
 * AI Augmented Matching: Analyzes job descriptions for hidden skill requirements.
 */
export const getAISmartMatches = async (user, jobs) => {
  try {
    const prompt = `Analyze these jobs for a freelancer with skills: ${user.skills.join(', ')}.
    Jobs: ${jobs.map(j => `[${j.title}: ${j.description}]`).join(' | ')}
    
    Rank the top 3 jobs based on hidden context (e.g., if use mentions "modern web", React might be a plus).
    Return JSON only: [{ "jobId": "id", "aiScore": 95, "reason": "High contextual alignment" }]`;

    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [{ role: "system", content: prompt }],
      response_format: { type: "json_object" }
    });

    return JSON.parse(response.choices[0].message.content);
  } catch (error) {
    return [];
  }
};
