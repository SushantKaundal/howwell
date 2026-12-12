import { badRequest } from '../utils/errors.js';

/**
 * Validate submitted answers against the published quiz snapshot.
 * Exactly one known option is required for every published question;
 * unknown, duplicate or missing question IDs and invalid options are rejected.
 * @returns {Map<string,string>} questionId -> optionId
 */
export function buildAnswerMap(questions, answers) {
  if (!Array.isArray(answers)) throw badRequest('answers must be an array.', 'INVALID_ANSWERS');
  if (answers.length !== questions.length) {
    throw badRequest(`Answer all ${questions.length} questions.`, 'INVALID_ANSWERS');
  }
  const byId = new Map(questions.map((q) => [q.id, q]));
  const answerMap = new Map();
  for (const answer of answers) {
    const questionId = answer?.questionId;
    const optionId = answer?.optionId;
    if (typeof questionId !== 'string' || typeof optionId !== 'string') {
      throw badRequest('Each answer needs a questionId and optionId.', 'INVALID_ANSWERS');
    }
    const question = byId.get(questionId);
    if (!question) throw badRequest('Answer refers to an unknown question.', 'INVALID_ANSWERS');
    if (answerMap.has(questionId)) throw badRequest('Duplicate answer for a question.', 'INVALID_ANSWERS');
    if (!question.options.some((o) => o.id === optionId)) {
      throw badRequest('Answer refers to an unknown option.', 'INVALID_ANSWERS');
    }
    answerMap.set(questionId, optionId);
  }
  // Lengths match and there are no duplicates/unknowns, so every question is answered.
  return answerMap;
}

/** Score using the stored answer key only; never trust the request for answers. */
export function scoreQuiz(questions, answerMap) {
  const score = questions.reduce((sum, q) => sum + Number(answerMap.get(q.id) === q.correctOptionId), 0);
  const total = questions.length;
  const percentage = Math.round((score / total) * 100);
  return { score, total, percentage };
}

/** Playful, non-judgemental feedback band. Mirrors client/src/lib/feedback.js. */
export function feedbackFor(score, total) {
  const scaled = total ? (score / total) * 10 : 0;
  if (scaled >= 8) return 'Quiz champion!';
  if (scaled >= 4) return 'You know me pretty well!';
  return 'Still discovering!';
}
