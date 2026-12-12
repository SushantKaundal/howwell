import { Question } from '../models/Question.js';
import { CATEGORIES, CATEGORY_IDS } from '../config/categories.js';
import { LIMITS } from '../config/limits.js';
import { badRequest } from '../utils/errors.js';

const publicQuestion = (q) => ({
  id: q.id,
  category: q.category,
  text: q.text,
  options: q.options.map((o) => ({ id: o.id, text: o.text })),
});

/** Parse `category` as one id or a comma-separated list. Returns [] for "any category". */
export function parseCategories(category) {
  if (category === undefined || category === '') return [];
  if (typeof category !== 'string') throw badRequest('Unknown category.', 'INVALID_CATEGORY');
  const ids = [...new Set(category.split(',').map((c) => c.trim()).filter(Boolean))];
  if (ids.some((id) => !CATEGORY_IDS.includes(id))) throw badRequest('Unknown category.', 'INVALID_CATEGORY');
  return ids;
}

function shuffle(items) {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * Random sample of active questions. No answer keys exist in the bank.
 * With several categories, questions are drawn evenly from each so small
 * categories are not drowned out by large ones, then shuffled together.
 */
export async function getRandomQuestions({ category, limit, exclude } = {}) {
  const categories = parseCategories(category);
  let size = LIMITS.QUESTIONS_LIMIT_DEFAULT;
  if (limit !== undefined && limit !== '') {
    size = Number(limit);
    if (!Number.isInteger(size) || size < 1) throw badRequest('limit must be a positive integer.');
    size = Math.min(size, LIMITS.QUESTIONS_LIMIT_MAX);
  }
  const base = { active: true };
  if (Array.isArray(exclude) && exclude.length) base.id = { $nin: exclude.slice(0, 200) };

  if (categories.length <= 1) {
    const match = categories.length ? { ...base, category: categories[0] } : base;
    const docs = await Question.aggregate([{ $match: match }, { $sample: { size } }]);
    return docs.map(publicQuestion);
  }

  const perCategory = Math.ceil(size / categories.length);
  const batches = await Promise.all(
    categories.map((c) => Question.aggregate([{ $match: { ...base, category: c } }, { $sample: { size: perCategory } }])),
  );
  // Round-robin so any prefix of the result is balanced, then lightly shuffle within rounds.
  const mixed = [];
  for (let i = 0; i < perCategory; i += 1) mixed.push(...shuffle(batches.map((b) => b[i]).filter(Boolean)));
  return mixed.slice(0, size).map(publicQuestion);
}

export async function getCategories() {
  const rows = await Question.aggregate([{ $match: { active: true } }, { $group: { _id: '$category', count: { $sum: 1 } } }]);
  const counts = Object.fromEntries(rows.map((r) => [r._id, r.count]));
  return CATEGORIES.map((c) => ({ id: c.id, label: c.label, count: counts[c.id] ?? 0 })).filter((c) => c.count > 0);
}

export async function findActiveByIds(ids) {
  return Question.find({ id: { $in: ids }, active: true }).lean();
}
