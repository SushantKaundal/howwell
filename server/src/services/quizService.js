import { Quiz } from '../models/Quiz.js';
import { Attempt } from '../models/Attempt.js';
import { LIMITS } from '../config/limits.js';
import { findActiveByIds } from './questionService.js';
import { badRequest, forbidden, notFound, unauthorized } from '../utils/errors.js';
import { cleanText } from '../utils/text.js';
import { generateOwnerToken, generateSlug, hashToken, randomId, tokenMatchesHash } from '../utils/crypto.js';

const OPTION_IDS = ['a', 'b', 'c', 'd'];

export function validateName(value, max, label) {
  const name = cleanText(value);
  if (!name) throw badRequest(`${label} is required.`);
  if (name.length > max) throw badRequest(`${label} must be ${max} characters or fewer.`);
  return name;
}

/** Validate a creator's custom multiple-choice question and normalise option IDs to a–d. */
function buildCustomQuestion(input, index) {
  const text = cleanText(input.text);
  if (text.length < 3 || text.length > LIMITS.QUESTION_TEXT_MAX) {
    throw badRequest(`Question ${index + 1}: text must be 3–${LIMITS.QUESTION_TEXT_MAX} characters.`);
  }
  if (!Array.isArray(input.options)) throw badRequest(`Question ${index + 1}: options are required.`);
  if (input.options.length < LIMITS.OPTIONS_MIN || input.options.length > LIMITS.OPTIONS_MAX) {
    throw badRequest(`Question ${index + 1}: add ${LIMITS.OPTIONS_MIN}–${LIMITS.OPTIONS_MAX} options.`);
  }
  const seen = new Set();
  const submittedIds = new Set();
  const options = input.options.map((opt, i) => {
    const optText = cleanText(typeof opt === 'string' ? opt : opt?.text);
    if (!optText || optText.length > LIMITS.OPTION_TEXT_MAX) {
      throw badRequest(`Question ${index + 1}: each option must be 1–${LIMITS.OPTION_TEXT_MAX} characters.`);
    }
    const key = optText.toLowerCase();
    if (seen.has(key)) throw badRequest(`Question ${index + 1}: options must be different.`);
    seen.add(key);
    const submittedId = typeof opt === 'object' && typeof opt?.id === 'string' ? opt.id : OPTION_IDS[i];
    if (submittedIds.has(submittedId)) throw badRequest(`Question ${index + 1}: duplicate option id.`);
    submittedIds.add(submittedId);
    return { submittedId, id: OPTION_IDS[i], text: optText };
  });
  const correct = options.find((o) => o.submittedId === input.correctOptionId);
  if (!correct) throw badRequest(`Question ${index + 1}: choose your answer.`, 'INVALID_ANSWER_KEY');
  return {
    id: `custom-${randomId(6)}`,
    text,
    options: options.map(({ id, text: t }) => ({ id, text: t })),
    correctOptionId: correct.id,
    custom: true,
  };
}

/**
 * Validate a create-quiz payload and build immutable question snapshots.
 * Bank question text/options always come from the database, never the request.
 */
export async function buildQuizSnapshot(body) {
  if (!body || typeof body !== 'object') throw badRequest('Request body must be a JSON object.');
  const creatorName = validateName(body.creatorName, LIMITS.CREATOR_NAME_MAX, 'Your name');
  const { questions } = body;
  if (!Array.isArray(questions) || questions.length !== LIMITS.QUESTIONS_PER_QUIZ) {
    throw badRequest(`A quiz needs exactly ${LIMITS.QUESTIONS_PER_QUIZ} questions.`, 'INVALID_QUESTIONS');
  }

  const bankIds = [];
  for (const [i, q] of questions.entries()) {
    if (!q || typeof q !== 'object') throw badRequest(`Question ${i + 1} is invalid.`, 'INVALID_QUESTIONS');
    if (q.questionId !== undefined) {
      if (typeof q.questionId !== 'string' || typeof q.correctOptionId !== 'string') {
        throw badRequest(`Question ${i + 1}: questionId and correctOptionId are required.`, 'INVALID_QUESTIONS');
      }
      if (bankIds.includes(q.questionId)) throw badRequest('Each question can only be used once.', 'DUPLICATE_QUESTION');
      bankIds.push(q.questionId);
    }
  }

  const bank = new Map((await findActiveByIds(bankIds)).map((q) => [q.id, q]));
  const snapshots = questions.map((q, i) => {
    if (q.questionId === undefined) return buildCustomQuestion(q, i);
    const source = bank.get(q.questionId);
    if (!source) throw badRequest(`Question ${i + 1} is no longer available. Please replace it.`, 'UNKNOWN_QUESTION');
    if (!source.options.some((o) => o.id === q.correctOptionId)) {
      throw badRequest(`Question ${i + 1}: choose one of the listed answers.`, 'INVALID_ANSWER_KEY');
    }
    return {
      id: source.id,
      text: source.text,
      options: source.options.map((o) => ({ id: o.id, text: o.text })),
      correctOptionId: q.correctOptionId,
      custom: false,
    };
  });

  const texts = new Set(snapshots.map((s) => s.text.toLowerCase()));
  if (texts.size !== snapshots.length) throw badRequest('Each question must be different.', 'DUPLICATE_QUESTION');
  return { creatorName, questions: snapshots };
}

export async function createQuiz(body, { publicBaseUrl }) {
  const { creatorName, questions } = await buildQuizSnapshot(body);
  const ownerToken = generateOwnerToken();
  const ownerTokenHash = hashToken(ownerToken);
  for (let tries = 0; ; tries += 1) {
    const slug = generateSlug();
    try {
      await Quiz.create({ slug, creatorName, ownerTokenHash, questions });
      return { slug, shareUrl: `${publicBaseUrl}/q/${slug}`, ownerToken };
    } catch (err) {
      if (err?.code === 11000 && tries < 3) continue; // astronomically unlikely slug collision
      throw err;
    }
  }
}

const SLUG_PATTERN = /^[A-Za-z0-9_-]{6,32}$/;

export async function findQuizBySlug(slug, { withOwnerHash = false } = {}) {
  if (typeof slug !== 'string' || !SLUG_PATTERN.test(slug)) throw notFound('Quiz not found.', 'QUIZ_NOT_FOUND');
  const query = Quiz.findOne({ slug, status: 'published' });
  if (withOwnerHash) query.select('+ownerTokenHash');
  const quiz = await query.lean();
  if (!quiz) throw notFound('Quiz not found.', 'QUIZ_NOT_FOUND');
  return quiz;
}

/** Public view: never includes correctOptionId or ownerTokenHash. */
export function toPublicQuiz(quiz) {
  return {
    slug: quiz.slug,
    creatorName: quiz.creatorName,
    createdAt: quiz.createdAt,
    total: quiz.questions.length,
    questions: quiz.questions.map((q) => ({
      id: q.id,
      text: q.text,
      options: q.options.map((o) => ({ id: o.id, text: o.text })),
    })),
  };
}

export function extractBearer(header) {
  if (typeof header !== 'string') return null;
  const match = /^Bearer\s+([A-Za-z0-9_-]{20,128})$/.exec(header.trim());
  return match ? match[1] : null;
}

export async function findOwnedQuiz(slug, authHeader) {
  const quiz = await findQuizBySlug(slug, { withOwnerHash: true });
  if (!authHeader) throw unauthorized();
  const token = extractBearer(authHeader);
  if (!token || !tokenMatchesHash(token, quiz.ownerTokenHash)) throw forbidden();
  return quiz;
}

export async function getManageView(slug, authHeader, { publicBaseUrl }) {
  const quiz = await findOwnedQuiz(slug, authHeader);
  const [attempts, totalAttempts, stats] = await Promise.all([
    Attempt.find({ quizId: quiz._id })
      .sort({ submittedAt: -1, _id: -1 })
      .limit(LIMITS.MANAGE_ATTEMPTS_MAX)
      .lean(),
    Attempt.countDocuments({ quizId: quiz._id }),
    Attempt.aggregate([{ $match: { quizId: quiz._id } }, { $group: { _id: null, avg: { $avg: '$score' } } }]),
  ]);
  return {
    slug: quiz.slug,
    creatorName: quiz.creatorName,
    createdAt: quiz.createdAt,
    shareUrl: `${publicBaseUrl}/q/${quiz.slug}`,
    questions: quiz.questions.map((q) => ({
      id: q.id,
      text: q.text,
      options: q.options.map((o) => ({ id: o.id, text: o.text })),
      correctOptionId: q.correctOptionId,
      custom: Boolean(q.custom),
    })),
    stats: {
      totalAttempts,
      averageScore: stats[0] ? Math.round(stats[0].avg * 10) / 10 : null,
    },
    attempts: attempts.map((a) => ({
      attemptId: a.attemptPublicId,
      nickname: a.nickname,
      score: a.score,
      total: a.total,
      submittedAt: a.submittedAt,
    })),
  };
}

/** Delete a quiz and all its attempts. Attempts go first so no orphaned personal data remains. */
export async function deleteQuiz(slug, authHeader) {
  const quiz = await findOwnedQuiz(slug, authHeader);
  await Attempt.deleteMany({ quizId: quiz._id });
  await Quiz.deleteOne({ _id: quiz._id });
}
