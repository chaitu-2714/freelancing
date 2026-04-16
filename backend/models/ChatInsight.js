import mongoose from 'mongoose';

const chatInsightSchema = new mongoose.Schema({
  job: { type: mongoose.Schema.Types.ObjectId, ref: 'Job', required: true },
  chatRoomId: { type: String, required: true },
  lastAnalysedMessageAt: { type: Date, default: Date.now },
  riskLevel: { type: String, enum: ['Low', 'Medium', 'High', 'Unknown'], default: 'Low' },
  suggestions: [{ type: String }],
  successScore: { type: Number, min: 0, max: 100 },
  compatibilityScore: { type: Number, default: 0 },
  personalityTone: { type: String, default: 'Neutral' },
  dealDropProbability: { type: Number, default: 0 },
  warnings: [{ type: String }],
  strategyAdvice: { type: String },
  updatedAt: { type: Date, default: Date.now }
});

export default mongoose.model('ChatInsight', chatInsightSchema);
