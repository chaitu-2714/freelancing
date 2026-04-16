import Job from '../models/Job.js';
import User from '../models/User.js';
import Proposal from '../models/Proposal.js';
import { detectFakeClient, predictDeadline } from '../services/aiEngine.js';
import { improveJobDescription } from '../services/aiService.js';
import { calculateJobMatch } from '../services/matchingService.js';

export const getJobs = async (req, res) => {
  try {
    const { budgetMin, budgetMax, skills, search, category } = req.query;
    let query = { status: 'Open' }; 
    
    if (category) query.category = category;
    
    if (budgetMin || budgetMax) {
      query.budget = {};
      if (budgetMin) query.budget.$gte = Number(budgetMin);
      if (budgetMax) query.budget.$lte = Number(budgetMax);
    }
    
    if (skills) {
      const skillArray = skills.split(',').map(s => s.trim());
      query.skills = { $in: skillArray.map(s => new RegExp(s, 'i')) };
    }

    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } }
      ];
    }
    
    const jobs = await Job.find(query).populate('client', 'name profileImage averageRating totalReviews trustScore');
    res.json(jobs);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getMyJobs = async (req, res) => {
  try {
    // Ensuring we use a reliable ID for the current authenticated client
    const currentUserId = req.user._id || req.user.id;
    console.log(`[BACKEND] Fetching jobs for client ID: ${currentUserId}`);
    
    // Requirement: Fetch only jobs posted by the logged-in client
    const jobs = await Job.find({ client: currentUserId });
    
    // Enrich jobs with their respective proposals/applicants
    const jobsWithProposals = await Promise.all(
      jobs.map(async (job) => {
        const proposals = await Proposal.find({ job: job._id })
          .populate('freelancer', 'name skills profileImage trustScore averageRating totalReviews email phone address');
        return {
          ...job.toObject(),
          proposals
        };
      })
    );

    res.json(jobsWithProposals);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const createJob = async (req, res) => {
  try {
    const { title, description, budget, deadline, skills, category } = req.body;
    const job = new Job({
      client: req.user._id,
      title,
      description,
      budget,
      deadline,
      skills: skills || [],
      category: category || 'Web Development'
    });
    const createdJob = await job.save();

    // Fire & Forget: Trigger AI Risk and Deadline Analysis
    const performJobAnalysis = async () => {
      try {
        const client = await User.findById(req.user._id).lean();
        const [risk, prediction] = await Promise.all([
          detectFakeClient(createdJob, { name: client.name, trustScore: client.trustScore }),
          predictDeadline(description, budget)
        ]);

        await Job.findByIdAndUpdate(createdJob._id, {
          riskScore: risk.riskScore,
          riskLabel: risk.label,
          predictedDays: prediction.predictedDays
        });
      } catch (err) {
        console.error('Job AI Analysis Failed:', err);
      }
    };
    performJobAnalysis();

    res.status(201).json(createdJob);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const improveJobDesc = async (req, res) => {
  try {
    const { description } = req.body;
    const improved = await improveJobDescription(description);
    res.json({ improved });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getRecommendedJobs = async (req, res) => {
  try {
     const matches = await calculateJobMatch(req.user._id);

     const recommendationsWithMetadata = matches.map(m => {
        let matchLabel = 'Recommended';
        if (m.matchScore >= 90) matchLabel = 'Best Match 🔥';
        else if (m.matchScore >= 80) matchLabel = 'High Match';
        
        return {
           ...m,
           matchLabel,
           matchScore: m.matchScore
        };
     });

     res.json(recommendationsWithMetadata);
  } catch (error) {
     res.status(500).json({ message: error.message });
  }
};
