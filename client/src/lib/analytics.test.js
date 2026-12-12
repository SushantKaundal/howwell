import { describe, expect, it } from 'vitest';
import { sanitizePath, sanitizeProps } from './analytics.js';
import { feedbackFor } from './feedback.js';

describe('analytics sanitisation', () => {
  it('removes slugs, attempt ids and manage paths', () => {
    expect(sanitizePath('/q/AbC123xyz_-9/result/att123')).toBe('/q/:slug/result/:attemptId');
    expect(sanitizePath('/q/AbC123xyz_-9')).toBe('/q/:slug');
    expect(sanitizePath('/q/AbC123xyz_-9/leaderboard')).toBe('/q/:slug/leaderboard');
    expect(sanitizePath('/manage/AbC123xyz_-9')).toBe('/manage/:slug');
    expect(sanitizePath('/create')).toBe('/create');
  });
  it('drops non-whitelisted properties such as names and tokens', () => {
    expect(sanitizeProps({ method: 'whatsapp', creatorName: 'Asha', ownerToken: 'x', score_band: 'high', nested: {} })).toEqual({
      method: 'whatsapp',
      score_band: 'high',
    });
  });
});

describe('feedback bands', () => {
  it.each([
    [0, 'Still discovering!'],
    [3, 'Still discovering!'],
    [4, 'You know me pretty well!'],
    [7, 'You know me pretty well!'],
    [8, 'Quiz champion!'],
    [10, 'Quiz champion!'],
  ])('%i/10 -> %s', (score, title) => expect(feedbackFor(score, 10).title).toBe(title));
});
