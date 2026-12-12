import { Attempt } from '../models/Attempt.js';
import { LIMITS } from '../config/limits.js';
import { badRequest, notFound } from '../utils/errors.js';
import { generateAttemptId } from '../utils/crypto.js';
import { buildAnswerMap, feedbackFor, scoreQuiz } from './scoring.js';
import { findQuizBySlug, validateName } from './quizService.js';

const KEY_PATTERN = new RegExp(`^[A-Za-z0-9_-]{${LIMITS.IDEMPOTENCY_KEY_MIN},${LIMITS.IDEMPOTENCY_KEY_MAX}}$`);

/** Leaderboard order: score desc, submittedAt asc, then _id asc for stable ties. */
const LEADERBOARD_SORT = { score: -1, submittedAt: 1, _id: 1 };

async function rankOf(attempt) {
  const ahead = await Attempt.countDocuments({
    quizId: attempt.quizId,
    $or: [
      { score: { $gt: attempt.score } },
      { score: attempt.score, submittedAt: { $lt: attempt.submittedAt } },
      { score: attempt.score, submittedAt: attempt.submittedAt, _id: { $lt: attempt._id } },
    ],
  });
  return ahead + 1;
}

async function toResult(attempt, quiz) {
  return {
    attemptId: attempt.attemptPublicId,
    quizSlug: quiz.slug,
    creatorName: quiz.creatorName,
    nickname: attempt.nickname,
    score: attempt.score,
    total: attempt.total,
    percentage: Math.round((attempt.score / attempt.total) * 100),
    feedback: feedbackFor(attempt.score, attempt.total),
    rank: await rankOf(attempt),
    submittedAt: attempt.submittedAt,
  };
}

/**
 * Score a submission on the server. Retries with the same idempotency key
 * return the original result instead of creating a second attempt.
 * @returns {{ result: object, created: boolean }}
 */
export async function submitAttempt(slug, body) {
  const quiz = await findQuizBySlug(slug);
  if (!body || typeof body !== 'object') throw badRequest('Request body must be a JSON object.');
  const { idempotencyKey } = body;
  if (typeof idempotencyKey !== 'string' || !KEY_PATTERN.test(idempotencyKey)) {
    throw badRequest('A valid idempotencyKey is required.', 'INVALID_IDEMPOTENCY_KEY');
  }

  const existing = await Attempt.findOne({ quizId: quiz._id, idempotencyKey }).lean();
  if (existing) return { result: await toResult(existing, quiz), created: false };

  const nickname = validateName(body.nickname, LIMITS.NICKNAME_MAX, 'Nickname');
  const answerMap = buildAnswerMap(quiz.questions, body.answers);
  const { score, total } = scoreQuiz(quiz.questions, answerMap);

  try {
    const attempt = await Attempt.create({
      quizId: quiz._id,
      attemptPublicId: generateAttemptId(),
      nickname,
      score,
      total,
      submittedAt: new Date(),
      idempotencyKey,
    });
    return { result: await toResult(attempt.toObject(), quiz), created: true };
  } catch (err) {
    if (err?.code === 11000) {
      // Concurrent retry won the race: return the stored attempt.
      const raced = await Attempt.findOne({ quizId: quiz._id, idempotencyKey }).lean();
      if (raced) return { result: await toResult(raced, quiz), created: false };
    }
    throw err;
  }
}

export async function getAttempt(slug, attemptId) {
  const quiz = await findQuizBySlug(slug);
  if (typeof attemptId !== 'string' || !/^[A-Za-z0-9_-]{8,32}$/.test(attemptId)) {
    throw notFound('Result not found.', 'ATTEMPT_NOT_FOUND');
  }
  const attempt = await Attempt.findOne({ quizId: quiz._id, attemptPublicId: attemptId }).lean();
  if (!attempt) throw notFound('Result not found.', 'ATTEMPT_NOT_FOUND');
  return toResult(attempt, quiz);
}

function parseNonNegativeInt(value, fallback, label) {
  if (value === undefined || value === '') return fallback;
  const n = Number(value);
  if (!Number.isInteger(n) || n < 0) throw badRequest(`${label} must be a non-negative integer.`);
  return n;
}

export async function getLeaderboard(slug, query = {}) {
  const quiz = await findQuizBySlug(slug);
  const limit = Math.min(Math.max(parseNonNegativeInt(query.limit, LIMITS.LEADERBOARD_DEFAULT, 'limit'), 1), LIMITS.LEADERBOARD_MAX);
  const offset = Math.min(parseNonNegativeInt(query.offset, 0, 'offset'), 100000);
  const [rows, totalAttempts] = await Promise.all([
    Attempt.find({ quizId: quiz._id }, { nickname: 1, score: 1, total: 1 })
      .sort(LEADERBOARD_SORT)
      .skip(offset)
      .limit(limit)
      .lean(),
    Attempt.countDocuments({ quizId: quiz._id }),
  ]);
  return {
    creatorName: quiz.creatorName,
    total: quiz.questions.length,
    totalAttempts,
    offset,
    limit,
    hasMore: offset + rows.length < totalAttempts,
    entries: rows.map((r, i) => ({ rank: offset + i + 1, nickname: r.nickname, score: r.score, total: r.total })),
  };
}
