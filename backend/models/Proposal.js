import mongoose from 'mongoose';

const proposalSchema = new mongoose.Schema({
  job: { type: mongoose.Schema.Types.ObjectId, ref: 'Job', required: true },
  freelancer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  proposalText: { type: String, required: true },
  bidAmount: { type: Number, required: true },
  demoLink: { type: String }, // For project showcase/demo preview
  status: { type: String, enum: ['Pending', 'Accepted', 'Rejected'], default: 'Pending' },
  chatRoomId: { type: String }, // Unique ID to isolate this project's chat
  workspaceId: { type: mongoose.Schema.Types.ObjectId, ref: 'Workspace' }, 
  createdAt: { type: Date, default: Date.now }
});

export default mongoose.model('Proposal', proposalSchema);
