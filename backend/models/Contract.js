import mongoose from 'mongoose';

const contractSchema = new mongoose.Schema({
  job: { type: mongoose.Schema.Types.ObjectId, ref: 'Job', required: true },
  client: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  freelancer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  contractText: { type: String, required: true },
  scopeOfWork: { type: [String] },
  timeline: { type: String },
  paymentTerms: { type: String },
  signedByClient: { type: Boolean, default: false },
  signedByFreelancer: { type: Boolean, default: false },
  signedAtClient: { type: Date },
  signedAtFreelancer: { type: Date },
  status: { type: String, enum: ['Draft', 'Active', 'Completed', 'Terminated'], default: 'Draft' }
}, { timestamps: true });

export default mongoose.model('Contract', contractSchema);
