import { describe, expect, it } from 'vitest';
import { validateQuestionBank } from '../src/services/questionBankValidator.js';
import { loadQuestionBank } from '../scripts/seed-lib.js';

describe('question bank validation', () => {
  it('accepts the shipped 500-question bank', async () => {
    const bank = await loadQuestionBank();
    const { ok, errors, counts } = validateQuestionBank(bank);
    expect(errors).toEqual([]);
    expect(ok).toBe(true);
    expect(bank).toHaveLength(500);
    expect(counts).toEqual({ favourites: 100, friendship: 75, love: 100, funny: 75, 'food-travel': 50, personality: 50, childhood: 50 });
  });

  it('detects duplicate ids, duplicate text, bad categories and bad options', async () => {
    const [first, second] = await loadQuestionBank();
    const bank = [
      first,
      { ...second, id: first.id },
      { ...second, id: 'love-999', category: 'love', text: first.text },
      { ...second, id: 'secret-001', category: 'secret', text: 'Some new question?' },
      { ...second, id: 'love-998', category: 'love', text: 'Another question?', options: second.options.slice(0, 3) },
      { ...second, id: 'love-997', category: 'love', text: 'Third question?', options: [...second.options.slice(0, 3), { id: 'd', text: second.options[0].text }] },
      { ...second, id: 'love-996', category: 'love', text: 'Fourth question?', correctOptionId: 'a' },
    ];
    const { ok, errors } = validateQuestionBank(bank, { checkCounts: false });
    expect(ok).toBe(false);
    const joined = errors.join('\n');
    expect(joined).toMatch(/duplicate id/);
    expect(joined).toMatch(/duplicate text/);
    expect(joined).toMatch(/unknown category/);
    expect(joined).toMatch(/exactly four options/);
    expect(joined).toMatch(/duplicate option text/);
    expect(joined).toMatch(/must not have a correct answer/);
  });

  it('checks category counts', async () => {
    const bank = (await loadQuestionBank()).slice(1);
    const { ok, errors } = validateQuestionBank(bank);
    expect(ok).toBe(false);
    expect(errors.join('\n')).toMatch(/expected 100, found 99/);
  });
});
