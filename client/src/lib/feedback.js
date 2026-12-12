/** Playful, non-judgemental score bands. A fun challenge, not a measure of the relationship. */
export function feedbackFor(score, total) {
  const scaled = total ? (score / total) * 10 : 0;
  if (scaled >= 8) return { band: 'high', title: 'Quiz champion!', emoji: '🏆', line: 'You really pay attention. Impressive!' };
  if (scaled >= 4) return { band: 'mid', title: 'You know me pretty well!', emoji: '✨', line: 'A solid score — there’s still a surprise or two left.' };
  return { band: 'low', title: 'Still discovering!', emoji: '🌱', line: 'Every quiz is a chance to learn something new.' };
}
