import { CATEGORIES } from '../src/config/categories.js';
import { validateQuestionBank } from '../src/services/questionBankValidator.js';
import { loadQuestionBank } from './seed-lib.js';

const bank = await loadQuestionBank();
const { ok, errors, counts } = validateQuestionBank(bank);
for (const c of CATEGORIES) console.log(`${c.label.padEnd(24)} ${String(counts[c.id]).padStart(4)} / ${c.count}`);
console.log(`Total ${bank.length}`);
if (!ok) {
  console.error(`\n${errors.length} problem(s):\n- ${errors.join('\n- ')}`);
  process.exit(1);
}
console.log('Question bank is valid.');
