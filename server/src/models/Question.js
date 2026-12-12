import mongoose from 'mongoose';

const optionSchema = new mongoose.Schema(
  { id: { type: String, required: true }, text: { type: String, required: true } },
  { _id: false },
);

const questionSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    category: { type: String, required: true, index: true },
    text: { type: String, required: true },
    options: { type: [optionSchema], required: true },
    active: { type: Boolean, default: true, index: true },
    // No correct answer: the creator chooses their own answer for each question.
  },
  { timestamps: true, versionKey: false },
);

export const Question = mongoose.models.Question || mongoose.model('Question', questionSchema);
