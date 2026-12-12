import { describe, expect, it } from 'vitest';
import { buildAnswerMap, feedbackFor, scoreQuiz } from '../src/services/scoring.js';

const questions = Array.from({ length: 10 }, (_, i) => ({
  id: `q${i}`,
  text: `Question ${i}?`,
  options: ['a', 'b', 'c', 'd'].map((id) => ({ id, text: id })),
  correctOptionId: 'b',
}));
const answers = (pick) => questions.map((q, i) => ({ questionId: q.id, optionId: pick(i) }));

describe('scoring', () => {
  it.each([
    [0, () => 'a'],
    [5, (i) => (i < 5 ? 'b' : 'c')],
    [10, () => 'b'],
  ])('scores %i/10', (expected, pick) => {
    const result = scoreQuiz(questions, buildAnswerMap(questions, answers(pick)));
    expect(result).toEqual({ score: expected, total: 10, percentage: expected * 10 });
  });

  it('rejects missing, duplicate, unknown question and unknown option answers', () => {
    const valid = answers(() => 'a');
    expect(() => buildAnswerMap(questions, valid.slice(0, 9))).toThrow(/Answer all/);
    expect(() => buildAnswerMap(questions, [...valid.slice(0, 9), valid[0]])).toThrow(/Duplicate/);
    expect(() => buildAnswerMap(questions, [...valid.slice(0, 9), { questionId: 'nope', optionId: 'a' }])).toThrow(/unknown question/);
    expect(() => buildAnswerMap(questions, [...valid.slice(0, 9), { questionId: 'q9', optionId: 'z' }])).toThrow(/unknown option/);
    expect(() => buildAnswerMap(questions, 'x')).toThrow(/array/);
  });

  it('gives non-insulting feedback bands', () => {
    expect(feedbackFor(0, 10)).toBe('Still discovering!');
    expect(feedbackFor(3, 10)).toBe('Still discovering!');
    expect(feedbackFor(4, 10)).toBe('You know me pretty well!');
    expect(feedbackFor(7, 10)).toBe('You know me pretty well!');
    expect(feedbackFor(8, 10)).toBe('Quiz champion!');
    expect(feedbackFor(10, 10)).toBe('Quiz champion!');
  });
});
