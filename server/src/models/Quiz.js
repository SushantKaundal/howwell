import mongoose from 'mongoose';

const optionSchema = new mongoose.Schema(
  { id: { type: String, required: true }, text: { type: String, required: true } },
  { _id: false },
);

// Immutable snapshot of each question as published: later edits to the
// question bank never change an existing quiz.
const quizQuestionSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    text: { type: String, required: true },
    options: { type: [optionSchema], required: true },
    correctOptionId: { type: String, required: true },
    custom: { type: Boolean, default: false },
  },
  { _id: false },
);

const quizSchema = new mongoose.Schema(
  {
    slug: { type: String, required: true, unique: true },
    creatorName: { type: String, required: true },
    ownerTokenHash: { type: String, required: true, select: false },
    questions: { type: [quizQuestionSchema], required: true },
    status: { type: String, enum: ['published'], default: 'published' },
  },
  { timestamps: true, versionKey: false },
);

export const Quiz = mongoose.models.Quiz || mongoose.model('Quiz', quizSchema);
