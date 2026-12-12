import mongoose from 'mongoose';

const attemptSchema = new mongoose.Schema(
  {
    quizId: { type: mongoose.Schema.Types.ObjectId, ref: 'Quiz', required: true },
    attemptPublicId: { type: String, required: true, unique: true },
    nickname: { type: String, required: true },
    score: { type: Number, required: true, min: 0 },
    total: { type: Number, required: true, min: 1 },
    submittedAt: { type: Date, required: true, default: () => new Date() },
    idempotencyKey: { type: String, required: true },
    // Individual answers are intentionally not stored (data minimisation).
  },
  { versionKey: false },
);

attemptSchema.index({ quizId: 1, idempotencyKey: 1 }, { unique: true });
attemptSchema.index({ quizId: 1, score: -1, submittedAt: 1, _id: 1 });

export const Attempt = mongoose.models.Attempt || mongoose.model('Attempt', attemptSchema);
