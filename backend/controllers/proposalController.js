import Proposal from '../models/Proposal.js';
import Job from '../models/Job.js';
import { boostProposal } from '../services/aiEngine.js';
import { generateProposalContent } from '../services/aiService.js';
import { createContract } from './contractController.js';

export const generateAIProposal = async (req, res) => {
  try {
    const { jobId } = req.body;
    const job = await Job.findById(jobId);
    if (!job) return res.status(404).json({ message: 'Job not found' });
    
    // Pass job description and freelancer skills (from req.user)
    const aiText = await generateProposalContent(job.description, req.user.skills?.join(', '));
    res.json({ generatedProposalText: aiText });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const submitProposal = async (req, res) => {
  try {
    const { job: jobId, proposalText, bidAmount } = req.body;
    
    // Avoid duplicate proposals
    const existing = await Proposal.findOne({ job: jobId, freelancer: req.user._id });
    if (existing) {
      return res.status(400).json({ message: 'You have already applied for this job' });
    }

    const proposal = new Proposal({
      job: jobId,
      freelancer: req.user._id,
      proposalText,
      bidAmount
    });
    
    await proposal.save();
    
    // Emit notification event via socket.io (accessible via req.app.get('io') if configured)
    
    res.status(201).json(proposal);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getMyProposals = async (req, res) => {
  try {
    const proposals = await Proposal.find({ freelancer: req.user._id }).populate({
      path: 'job',
      populate: { path: 'client', select: 'name trustScore profileImage averageRating totalReviews email phone address' }
    });
    res.json(proposals);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
export const boostProposalContent = async (req, res) => {
  try {
    const { content, jobId } = req.body;
    const job = await Job.findById(jobId);
    if (!job) return res.status(404).json({ message: 'Job not found' });

    const boosted = await boostProposal(content, job.description);
    res.json(boosted);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const acceptProposal = async (req, res) => {
  try {
    const { id } = req.params;
    const proposal = await Proposal.findById(id).populate('job');
    
    if (!proposal) return res.status(404).json({ message: 'Proposal not found' });
    
    // Authorization check
    if (proposal.job.client.toString() !== req.user._id.toString()) {
       return res.status(401).json({ message: 'Not authorized to accept this proposal' });
    }

    const chatRoomId = `comms_${proposal.job._id}_${proposal.freelancer}`;
    
    // 1. Accept this proposal
    proposal.status = 'Accepted';
    proposal.chatRoomId = chatRoomId;
    await proposal.save();
    
    // 2. Auto-reject all other pending proposals for this specific job
    await Proposal.updateMany(
      { job: proposal.job._id, _id: { $ne: id }, status: 'Pending' },
      { status: 'Rejected' }
    );
    
    // 3. Update Job status to Assigned
    const job = await Job.findById(proposal.job._id);
    job.status = 'Assigned';
    await job.save();
    
    // 4. GENERATE AI CONTRACT
    const contractId = await createContract(proposal.job._id, proposal.freelancer, proposal.job.client, proposal.bidAmount);
    
    res.json({ message: 'Project Stream Initialized & AI Contract Generated', chatRoomId, contractId });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const rejectProposal = async (req, res) => {
  try {
    const { id } = req.params;
    const proposal = await Proposal.findById(id).populate('job');
    
    if (!proposal) return res.status(404).json({ message: 'Proposal not found' });
    
    if (proposal.job.client.toString() !== req.user._id.toString()) {
       return res.status(401).json({ message: 'Not authorized to reject this proposal' });
    }

    proposal.status = 'Rejected';
    await proposal.save();
    
    res.json({ message: 'Proposal Rejected' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
