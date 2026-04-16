import mongoose from 'mongoose';

const jobSchema = new mongoose.Schema({
  client: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  title: { type: String, required: true },
  description: { type: String, required: true },
  budget: { type: Number, required: true },
  deadline: { type: Date, required: true },
  skills: { type: [String], default: [] },
  category: { 
    type: String, 
    required: true, 
    enum: ['Web Development', 'Mobile Apps', 'UI/UX Design', 'AI/ML', 'Content Writing', 'Data Analysis', 'Video Editing'],
    default: 'Web Development'
  },
  status: { type: String, enum: ['Open', 'Assigned', 'InProgress', 'Completed', 'Cancelled'], default: 'Open' },
  freelancer: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  riskScore: { type: Number, default: 0 },
  riskLabel: { type: String, default: 'Low' },
  predictedDays: { type: Number },
  createdAt: { type: Date, default: Date.now }
});

export default mongoose.model('Job', jobSchema);
