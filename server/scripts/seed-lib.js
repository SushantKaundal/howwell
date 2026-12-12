import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { Question } from '../src/models/Question.js';
import { validateQuestionBank } from '../src/services/questionBankValidator.js';

export const QUESTIONS_PATH = fileURLToPath(new URL('../data/questions.json', import.meta.url));

export async function loadQuestionBank(path = QUESTIONS_PATH) {
  return JSON.parse(await readFile(path, 'utf8'));
}

/**
 * Idempotent upsert of the question bank by stable id. Questions removed from
 * the file are deactivated (not deleted). Existing quizzes are unaffected
 * because they store immutable snapshots.
 */
export async function seedQuestions(questions) {
  const bank = questions ?? (await loadQuestionBank());
  const { ok, errors } = validateQuestionBank(bank);
  if (!ok) throw new Error(`Question bank is invalid:\n- ${errors.slice(0, 20).join('\n- ')}`);

  const ops = bank.map((q) => ({
    updateOne: {
      filter: { id: q.id },
      update: { $set: { category: q.category, text: q.text, options: q.options, active: q.active } },
      upsert: true,
    },
  }));
  const result = await Question.bulkWrite(ops, { ordered: false });
  const deactivated = await Question.updateMany({ id: { $nin: bank.map((q) => q.id) }, active: true }, { $set: { active: false } });
  return {
    total: bank.length,
    inserted: result.upsertedCount,
    updated: result.modifiedCount,
    deactivated: deactivated.modifiedCount,
  };
}
