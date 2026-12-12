import { describe, expect, it } from 'vitest';
import { buildSlots, isComplete, sameTopics, toPayload } from './useCreateDraft.js';

const bank = (i) => ({ question: { id: `love-00${i}`, text: 'Q?', options: [{ id: 'a', text: 'A' }] }, answer: 'a' });

describe('create draft helpers', () => {
  it('builds the API payload for bank and custom questions', () => {
    const slots = [bank(1), { question: { id: 'custom-1', custom: true, text: 'Mine?', options: [{ id: 'a', text: 'X' }, { id: 'b', text: 'Y' }] }, answer: 'b' }];
    expect(toPayload('  Asha ', slots)).toEqual({
      creatorName: 'Asha',
      questions: [
        { questionId: 'love-001', correctOptionId: 'a' },
        { text: 'Mine?', options: [{ id: 'a', text: 'X' }, { id: 'b', text: 'Y' }], correctOptionId: 'b' },
      ],
    });
  });
  it('is complete only with 10 answered questions', () => {
    const ten = Array.from({ length: 10 }, (_, i) => bank(i));
    expect(isComplete(ten)).toBe(true);
    expect(isComplete(ten.slice(0, 9))).toBe(false);
    expect(isComplete([...ten.slice(0, 9), { ...ten[9], answer: null }])).toBe(false);
  });
});

describe('buildSlots', () => {
  const q = (id, category) => ({ id, category, text: `${id}?`, options: [{ id: 'a', text: 'A' }] });
  const fetched = Array.from({ length: 15 }, (_, i) => q(`funny-${100 + i}`, 'funny'));

  it('fills 10 fresh slots and returns the leftover pool', () => {
    const { slots, pool } = buildSlots([], fetched, ['funny']);
    expect(slots).toHaveLength(10);
    expect(slots.every((s) => s.answer === null)).toBe(true);
    expect(pool).toHaveLength(5);
  });

  it('keeps answered questions from chosen topics and custom ones, drops the rest', () => {
    const previous = [
      { question: q('love-001', 'love'), answer: 'a' },
      { question: q('funny-001', 'funny'), answer: 'a' },
      { question: { id: 'custom-x', custom: true, text: 'Mine?', options: [] }, answer: 'b' },
      { question: q('funny-002', 'funny'), answer: null },
    ];
    const { slots } = buildSlots(previous, fetched, ['funny']);
    expect(slots.map((s) => s.question.id).slice(0, 2)).toEqual(['funny-001', 'custom-x']);
    expect(slots).toHaveLength(10);
    expect(slots.some((s) => s.question.id === 'love-001')).toBe(false);
  });
});

describe('sameTopics', () => {
  it('ignores order', () => {
    expect(sameTopics(['love', 'funny'], ['funny', 'love'])).toBe(true);
    expect(sameTopics(['love'], ['love', 'funny'])).toBe(false);
  });
});
