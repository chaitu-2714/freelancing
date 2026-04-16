import Contract from '../models/Contract.js';
import Job from '../models/Job.js';
import Proposal from '../models/Proposal.js';
import { generateLegalContract } from '../services/aiService.js';

export const getContract = async (req, res) => {
  try {
    const { id } = req.params;
    const contract = await Contract.findById(id).populate('job client freelancer');
    if (!contract) return res.status(404).json({ message: 'Contract not found' });
    
    // Security: Only client or freelancer involved
    if (contract.client._id.toString() !== req.user._id.toString() && contract.freelancer._id.toString() !== req.user._id.toString()) {
       return res.status(401).json({ message: 'Not authorized to view this document.' });
    }
    
    res.json(contract);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const signContract = async (req, res) => {
  try {
    const { id } = req.body;
    const contract = await Contract.findById(id);
    if (!contract) return res.status(404).json({ message: 'No contract record found.' });

    if (req.user.role === 'Client' && contract.client.toString() === req.user._id.toString()) {
      contract.signedByClient = true;
      contract.signedAtClient = new Date();
    } else if (req.user.role === 'Freelancer' && contract.freelancer.toString() === req.user._id.toString()) {
      contract.signedByFreelancer = true;
      contract.signedAtFreelancer = new Date();
    } else {
      return res.status(401).json({ message: 'Unauthorized signature attempt.' });
    }

    if (contract.signedByClient && contract.signedByFreelancer) {
      contract.status = 'Active';
    }

    await contract.save();
    res.json({ message: 'Document Digitally Authorized', contract });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const createContract = async (jobId, freelancerId, clientId, bidAmount) => {
  try {
    const job = await Job.findById(jobId);
    const proposal = await Proposal.findOne({ job: jobId, freelancer: freelancerId }).populate('freelancer');
    
    const contractText = await generateLegalContract(job, proposal.freelancer, bidAmount);
    
    const contract = new Contract({
      job: jobId,
      client: clientId,
      freelancer: freelancerId,
      contractText,
      status: 'Draft'
    });
    
    await contract.save();
    return contract._id;
  } catch (error) {
    console.error("Internal Contract Creation Error:", error);
  }
};
