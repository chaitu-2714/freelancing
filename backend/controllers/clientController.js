import Job from '../models/Job.js';
import Proposal from '../models/Proposal.js';
import Contract from '../models/Contract.js';
import Message from '../models/Message.js';
import User from '../models/User.js';
import { generateContract, summarizeProject } from '../services/aiEngine.js';
import { createNotification } from '../services/notificationService.js';

export const getClientJobsWithProposals = async (req, res) => {
  try {
    // 1. Get all jobs posted by this client
    const jobs = await Job.find({ client: req.user._id });
    
    // 2. For each job, find all related proposals and populate freelancer details
    // We can use a more optimized query or just map over the jobs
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

export const acceptProposal = async (req, res) => {
  try {
    const { proposalId } = req.body;
    const proposal = await Proposal.findById(proposalId).populate('job');
    
    if (!proposal) return res.status(404).json({ message: 'Proposal not found' });
    
    // Ensure the job recruiter is the current user
    if (proposal.job.client.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to accept this proposal' });
    }

    proposal.status = 'Accepted';
    await proposal.save();

    // Mark job as InProgress and assign freelancer
    const job = await Job.findById(proposal.job._id);
    job.status = 'InProgress';
    job.freelancer = proposal.freelancer;
    await job.save();

    // Update Freelancer Hired Jobs Count
    await User.findByIdAndUpdate(proposal.freelancer, { $inc: { hiredJobs: 1 } });

    // Async Contract and Project Kickoff Generation
    const kickoffProject = async () => {
      try {
        const [client, freelancer, recentMessages] = await Promise.all([
          User.findById(job.client).lean(),
          User.findById(proposal.freelancer).lean(),
          Message.find({ job: job._id }).lean()
        ]);
        
        const [aiContract, aiSummary] = await Promise.all([
          generateContract(job, proposal, client, freelancer),
          summarizeProject(recentMessages)
        ]);
        
        const contract = new Contract({
          job: job._id,
          client: client._id,
          freelancer: freelancer._id,
          content: aiContract.content,
          milestones: aiContract.milestones.map(m => ({ ...m, status: 'Pending' })),
          status: 'Active',
          activities: [{
            action: 'Contract Signed',
            details: `Project started between ${client.name} and ${freelancer.name}`
          }]
        });
        await contract.save();
        
        // Notify via socket and Service
        const io = req.app.get('io');
        
        await createNotification(req.app, {
          recipient: freelancer._id,
          sender: client._id,
          type: 'Contract',
          title: 'Project Started!',
          message: `Congratulations! ${client.name} has accepted your proposal for "${job.title}".`,
          link: `/dashboard/contracts/${contract._id}`
        });

        if (io) {
          io.to(job._id.toString()).emit('project_started', {
            contractId: contract._id,
            summary: aiSummary.summary
          });
        }
      } catch (err) {
        console.error('Project Kickoff AI Task Failed:', err);
      }
    };
    kickoffProject();

    res.json({ message: 'Proposal accepted successfully. Project initiated via AI contract.', proposal });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
