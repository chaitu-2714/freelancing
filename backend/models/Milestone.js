import mongoose from 'mongoose';

const milestoneSchema = new mongoose.Schema({
  job: { type: mongoose.Schema.Types.ObjectId, ref: 'Job', required: true },
  client: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  freelancer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  title: { type: String, required: true },
  description: { type: String },
  amount: { type: Number, required: true },
  status: { 
    type: String, 
    enum: ['pending', 'in-progress', 'completed', 'paid'], 
    default: 'pending' 
  },
  transactionId: { type: String }, // For Razorpay payment reference
  paidAt: { type: Date }
}, { timestamps: true });

export default mongoose.model('Milestone', milestoneSchema);
