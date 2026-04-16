import Milestone from '../models/Milestone.js';
import Job from '../models/Job.js';
import Razorpay from 'razorpay';
import crypto from 'crypto';
import dotenv from 'dotenv';

dotenv.config();

const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID || 'rzp_test_dummy_key',
  key_secret: process.env.RAZORPAY_KEY_SECRET || 'rzp_test_dummy_secret',
});

export const createMilestone = async (req, res) => {
  try {
    const { jobId, freelancerId, title, description, amount } = req.body;
    
    const job = await Job.findById(jobId);
    if (!job) return res.status(404).json({ message: 'Job not found' });
    
    if (job.client.toString() !== req.user._id.toString()) {
      return res.status(401).json({ message: 'Only job owner can create milestones' });
    }

    const milestone = new Milestone({
      job: jobId,
      client: req.user._id,
      freelancer: freelancerId,
      title,
      description,
      amount,
      status: 'pending'
    });

    await milestone.save();
    res.status(201).json(milestone);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getJobMilestones = async (req, res) => {
  try {
    const { jobId } = req.params;
    const milestones = await Milestone.find({ job: jobId }).sort({ createdAt: 1 });
    res.json(milestones);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const updateMilestoneStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    
    const milestone = await Milestone.findById(id);
    if (!milestone) return res.status(404).json({ message: 'Milestone not found' });

    // Freelancer can only mark as completed
    if (req.user.role === 'Freelancer') {
      if (milestone.freelancer.toString() !== req.user._id.toString()) {
        return res.status(401).json({ message: 'Not authorized' });
      }
      if (status !== 'completed') {
        return res.status(400).json({ message: 'Freelancers can only mark as completed' });
      }
    }

    // Client can mark in-progress or completed (if they review and it's not done)
    if (req.user.role === 'Client') {
      if (milestone.client.toString() !== req.user._id.toString()) {
        return res.status(401).json({ message: 'Not authorized' });
      }
    }

    milestone.status = status;
    await milestone.save();
    res.json(milestone);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const payMilestone = async (req, res) => {
  try {
    const { id } = req.params;
    const milestone = await Milestone.findById(id);
    
    if (!milestone) return res.status(404).json({ message: 'Milestone not found' });
    if (milestone.client.toString() !== req.user._id.toString()) {
       return res.status(401).json({ message: 'Only client can pay' });
    }

    // Amount in paise for Razorpay
    const options = {
      amount: milestone.amount * 100, 
      currency: "INR",
      receipt: `receipt_${milestone._id}`,
    };

    const order = await razorpay.orders.create(options);
    res.json({ order, milestoneId: milestone._id });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const verifyPayment = async (req, res) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, milestoneId } = req.body;
    
    const body = razorpay_order_id + "|" + razorpay_payment_id;
    const expectedSignature = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET || 'rzp_test_dummy_secret')
      .update(body.toString())
      .digest("hex");

    if (expectedSignature === razorpay_signature) {
      const milestone = await Milestone.findById(milestoneId);
      milestone.status = 'paid';
      milestone.transactionId = razorpay_payment_id;
      milestone.paidAt = new Date();
      await milestone.save();
      
      res.json({ success: true, message: "Payment verified and milestone status updated" });
    } else {
      res.status(400).json({ success: false, message: "Invalid signature" });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
