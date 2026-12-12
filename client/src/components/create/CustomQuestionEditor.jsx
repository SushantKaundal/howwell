import { useId, useState } from 'react';
import { LIMITS } from '../../config/env.js';
import { Button } from '../Button.jsx';
import { InlineError } from '../States.jsx';

const IDS = ['a', 'b', 'c', 'd'];

/** Write a custom multiple-choice question (2–4 options) and pick your own answer. */
export function CustomQuestionEditor({ initial, onSave, onCancel }) {
  const uid = useId();
  const [text, setText] = useState(initial?.question?.custom ? initial.question.text : '');
  const [options, setOptions] = useState(
    initial?.question?.custom ? initial.question.options.map((o) => o.text) : ['', '', '', ''],
  );
  const [answer, setAnswer] = useState(initial?.question?.custom ? initial.answer : null);
  const [error, setError] = useState('');

  const save = (e) => {
    e.preventDefault();
    const q = text.trim().replace(/\s+/g, ' ');
    const filled = options.map((o, i) => ({ id: IDS[i], text: o.trim().replace(/\s+/g, ' ') })).filter((o) => o.text);
    if (q.length < 3) return setError('Write a question (at least 3 characters).');
    if (filled.length < 2) return setError('Add at least two answer options.');
    if (new Set(filled.map((o) => o.text.toLowerCase())).size !== filled.length) return setError('Each option must be different.');
    const chosenText = options[IDS.indexOf(answer)]?.trim();
    if (!answer || !chosenText) return setError('Tick the option that is your answer.');
    // Re-number options to a–d in order, keeping track of the chosen answer.
    const normalized = filled.map((o, i) => ({ ...o, newId: IDS[i] }));
    const chosen = normalized.find((o) => o.id === answer);
    onSave({
      question: { id: `custom-${Date.now().toString(36)}`, custom: true, text: q, options: normalized.map((o) => ({ id: o.newId, text: o.text })) },
      answer: chosen.newId,
    });
  };

  return (
    <form onSubmit={save} className="grid gap-4 animate-fade-up" noValidate>
      <h2 className="text-xl font-bold">Write your own question</h2>
      <div>
        <label htmlFor={`${uid}-q`} className="mb-1 block text-sm font-semibold">Question</label>
        <input
          id={`${uid}-q`}
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={LIMITS.questionText}
          placeholder="e.g. What’s my go-to karaoke song style?"
          className="w-full rounded-xl border-2 border-ink/10 bg-white px-4 py-3 focus:border-violet-brand"
          autoFocus
        />
      </div>
      <fieldset>
        <legend className="mb-2 text-sm font-semibold">Options — tick your answer (2 to 4 options)</legend>
        <div className="grid gap-2">
          {options.map((value, i) => (
            <div key={IDS[i]} className="flex items-center gap-2">
              <input
                type="radio"
                name={`${uid}-answer`}
                aria-label={`Option ${i + 1} is my answer`}
                checked={answer === IDS[i]}
                onChange={() => setAnswer(IDS[i])}
                className="size-5 shrink-0 accent-violet-brand"
              />
              <input
                value={value}
                onChange={(e) => setOptions((o) => o.map((v, j) => (j === i ? e.target.value : v)))}
                maxLength={LIMITS.optionText}
                aria-label={`Option ${i + 1}${i >= 2 ? ' (optional)' : ''}`}
                placeholder={`Option ${i + 1}${i >= 2 ? ' (optional)' : ''}`}
                className="w-full rounded-xl border-2 border-ink/10 bg-white px-4 py-2.5 focus:border-violet-brand"
              />
            </div>
          ))}
        </div>
      </fieldset>
      <p className="text-xs text-ink-soft">Keep it friendly. Please avoid sensitive topics or personal contact details.</p>
      <InlineError>{error}</InlineError>
      <div className="grid grid-cols-2 gap-3">
        <Button variant="secondary" onClick={onCancel}>Cancel</Button>
        <Button type="submit">Save question</Button>
      </div>
    </form>
  );
}
