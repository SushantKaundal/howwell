import { CATEGORIES } from '../config/categories.js';

const ID_PATTERN = /^[a-z][a-z-]*-\d{3}$/;
const norm = (s) => String(s).toLowerCase().replace(/[^a-z0-9]/g, '');

/**
 * Validate the version-controlled question bank before seeding.
 * Checks unique IDs, duplicate text, categories, per-category counts and options.
 * @returns {{ ok: boolean, errors: string[], counts: Record<string, number> }}
 */
export function validateQuestionBank(questions, { checkCounts = true } = {}) {
  const errors = [];
  const counts = Object.fromEntries(CATEGORIES.map((c) => [c.id, 0]));
  if (!Array.isArray(questions)) return { ok: false, errors: ['Bank must be a JSON array.'], counts };

  const ids = new Set();
  const texts = new Map();
  questions.forEach((q, i) => {
    const where = `#${i} (${q?.id ?? 'no id'})`;
    if (!q || typeof q !== 'object') return errors.push(`${where}: not an object`);
    if (typeof q.id !== 'string' || !ID_PATTERN.test(q.id)) errors.push(`${where}: invalid id`);
    else if (ids.has(q.id)) errors.push(`${where}: duplicate id`);
    else ids.add(q.id);

    if (!(q.category in counts)) errors.push(`${where}: unknown category "${q.category}"`);
    else {
      counts[q.category] += 1;
      if (typeof q.id === 'string' && !q.id.startsWith(`${q.category}-`)) {
        errors.push(`${where}: id prefix does not match category`);
      }
    }

    if (typeof q.text !== 'string' || q.text.trim().length < 5 || q.text.length > 140) {
      errors.push(`${where}: text must be 5–140 characters`);
    } else {
      const key = norm(q.text);
      if (texts.has(key)) errors.push(`${where}: duplicate text of ${texts.get(key)}`);
      else texts.set(key, q.id);
    }

    if (typeof q.active !== 'boolean') errors.push(`${where}: active must be boolean`);
    if ('correctOptionId' in q) errors.push(`${where}: bank questions must not have a correct answer`);

    if (!Array.isArray(q.options) || q.options.length !== 4) {
      errors.push(`${where}: exactly four options required`);
    } else {
      const optIds = q.options.map((o) => o?.id);
      if (optIds.join(',') !== 'a,b,c,d') errors.push(`${where}: option ids must be a,b,c,d`);
      const optTexts = q.options.map((o) => (typeof o?.text === 'string' ? norm(o.text) : ''));
      if (optTexts.some((t) => !t)) errors.push(`${where}: option text missing`);
      if (q.options.some((o) => typeof o?.text === 'string' && o.text.length > 60)) {
        errors.push(`${where}: option text over 60 characters`);
      }
      if (new Set(optTexts).size !== optTexts.length) errors.push(`${where}: duplicate option text`);
    }
  });

  if (checkCounts) {
    for (const c of CATEGORIES) {
      if (counts[c.id] !== c.count) errors.push(`category ${c.id}: expected ${c.count}, found ${counts[c.id]}`);
    }
  }
  return { ok: errors.length === 0, errors, counts };
}
