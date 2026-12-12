import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { loadConfig } from '../src/config/index.js';
import { connectDatabase } from '../src/db.js';
import { seedQuestions } from '../scripts/seed-lib.js';
import { Question } from '../src/models/Question.js';
import '../src/models/Quiz.js';
import '../src/models/Attempt.js';

export async function setupTestApp(envOverrides = {}) {
  const mongo = await MongoMemoryServer.create();
  await connectDatabase(mongo.getUri('knowme-test'));
  await seedQuestions();
  const config = loadConfig({
    NODE_ENV: 'test',
    CLIENT_ORIGIN: 'http://localhost:5173',
    PUBLIC_BASE_URL: 'https://knowme.test',
    RATE_LIMIT_CREATE_PER_HOUR: '100000',
    RATE_LIMIT_ATTEMPTS_PER_10_MIN: '100000',
    RATE_LIMIT_GENERAL_PER_15_MIN: '100000',
    ...envOverrides,
  });
  const app = createApp(config);
  return {
    app,
    api: () => request(app),
    async teardown() {
      await mongoose.disconnect();
      await mongo.stop();
    },
  };
}

/** Pick 10 bank questions and choose option `answerFor(i)` as the creator's answer. */
export async function buildQuizPayload({ creatorName = 'Asha', answerFor = () => 'a' } = {}) {
  const questions = await Question.find({ active: true }).sort({ id: 1 }).limit(10).lean();
  return {
    creatorName,
    questions: questions.map((q, i) => ({ questionId: q.id, correctOptionId: answerFor(i) })),
  };
}

let counter = 0;
export const newKey = () => `test-key-${Date.now()}-${counter++}`;
