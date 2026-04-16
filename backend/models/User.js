import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  role: { type: String, enum: ['Client', 'Freelancer'], required: true },
  skills: [{ type: String }],
   phone: { type: String },
   address: { type: String },
  portfolioLinks: [{ type: String }],
  profileImage: { type: String },
  trustScore: { type: Number, default: 100 },
  completedJobs: { type: Number, default: 0 },
  hiredJobs: { type: Number, default: 0 }, // Total jobs freelancer was hired for
  responseTime: { type: Number, default: 24 }, // Average hours to first reply
  completionRate: { type: Number, default: 100 }, // (completed / hired) * 100
  onTimeDelivery: { type: Number, default: 100 },
  skillAuthenticity: { type: Number, default: 0 },
  skillConfidence: { type: Number, default: 0 },
  averageRating: { type: Number, default: 0 },
  fraudScore: { type: Number, default: 0 }, // 0 (Safe) to 100 (Suspicious Fraud)
  totalReviews: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now }
});

export default mongoose.model('User', userSchema);
