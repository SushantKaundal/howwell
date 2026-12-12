import { useEffect, useState } from 'react';
import { KEYS, local } from '../lib/storage.js';
import { QUESTIONS_PER_QUIZ } from '../config/env.js';

export const emptyDraft = () => ({
  version: 1,
  step: 'name',
  creatorName: '',
  categories: [], // topics the creator picked
  slotsCategories: [], // topics the current slots were drawn from
  slots: [],
  index: 0,
  pool: [],
  seen: [],
});

function isValidDraft(d) {
  return d && d.version === 1 && Array.isArray(d.slots) && Array.isArray(d.pool) && typeof d.creatorName === 'string';
}

/** Create-quiz draft, persisted to localStorage so progress survives reloads. */
export function useCreateDraft() {
  const [draft, setDraft] = useState(() => {
    const saved = local.get(KEYS.createDraft);
    // Merge onto defaults so drafts saved before new fields existed still load.
    return isValidDraft(saved) ? { ...emptyDraft(), ...saved } : emptyDraft();
  });
  useEffect(() => local.set(KEYS.createDraft, draft), [draft]);
  const reset = () => {
    local.remove(KEYS.createDraft);
    setDraft(emptyDraft());
  };
  return [draft, setDraft, reset];
}

export const answeredCount = (slots) => slots.filter((s) => s.question && s.answer).length;
export const isComplete = (slots) => slots.length === QUESTIONS_PER_QUIZ && answeredCount(slots) === QUESTIONS_PER_QUIZ;

/** Convert slots into the POST /quizzes payload. */
export function toPayload(creatorName, slots) {
  return {
    creatorName: creatorName.trim(),
    questions: slots.map(({ question, answer }) =>
      question.custom
        ? { text: question.text, options: question.options.map((o) => ({ id: o.id, text: o.text })), correctOptionId: answer }
        : { questionId: question.id, correctOptionId: answer },
    ),
  };
}

export const sameTopics = (a = [], b = []) => a.length === b.length && a.every((x) => b.includes(x));

/**
 * Build the 10 quiz slots after the creator (re)picks topics. Already-answered
 * questions are kept if they are custom or still in a chosen topic; the rest
 * are filled from the freshly fetched pool. Returns the new slots and leftover pool.
 */
export function buildSlots(previousSlots, fetched, categories) {
  const kept = previousSlots
    .filter((s) => s.answer && (s.question.custom || categories.includes(s.question.category)))
    .slice(0, QUESTIONS_PER_QUIZ);
  const used = new Set(kept.map((s) => s.question.id));
  const fresh = fetched.filter((q) => !used.has(q.id));
  const needed = QUESTIONS_PER_QUIZ - kept.length;
  return {
    slots: [...kept, ...fresh.slice(0, needed).map((question) => ({ question, answer: null }))],
    pool: fresh.slice(needed),
  };
}
