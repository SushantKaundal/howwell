import { useState } from 'react';
import { styleFor } from '../../config/categories.js';

/**
 * Animated multi-select of question topics. Native checkboxes (visually hidden)
 * keep it accessible: Tab moves between topics, Space toggles.
 */
export function TopicPicker({ categories, selected, onChange }) {
  // Remember which card was toggled last so only that emoji wiggles.
  const [lastToggled, setLastToggled] = useState(null);
  const selectedSet = new Set(selected);
  const allSelected = categories.length > 0 && categories.every((c) => selectedSet.has(c.id));
  const totalQuestions = categories.filter((c) => selectedSet.has(c.id)).reduce((n, c) => n + (c.count ?? 0), 0);

  const toggle = (id) => {
    setLastToggled(id);
    onChange(selectedSet.has(id) ? selected.filter((x) => x !== id) : [...selected, id]);
  };

  return (
    <fieldset>
      <legend className="sr-only">Choose one or more topics</legend>
      <div className="mb-3 flex items-center justify-between gap-2">
        <p className="text-sm font-semibold text-ink-soft" aria-live="polite">
          {selected.length === 0 ? (
            'Pick at least one'
          ) : (
            <>
              <span className="text-violet-deep">{selected.length}</span> {selected.length === 1 ? 'topic' : 'topics'}
              {totalQuestions > 0 && <> · {totalQuestions} questions</>}
            </>
          )}
        </p>
        <button
          type="button"
          onClick={() => {
            setLastToggled(null);
            onChange(allSelected ? [] : categories.map((c) => c.id));
          }}
          className="rounded-full px-3 py-1.5 text-sm font-semibold text-violet-deep transition hover:bg-violet-soft"
        >
          {allSelected ? 'Clear all' : 'Select all ✨'}
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {categories.map((c, i) => {
          const s = styleFor(c.id);
          const on = selectedSet.has(c.id);
          return (
            <label
              key={c.id}
              style={{ animationDelay: `${i * 55}ms` }}
              className={`group relative flex min-h-32 cursor-pointer flex-col items-start gap-1 rounded-2xl p-3.5 text-left transition-all duration-200 ease-out animate-fade-up has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-violet-brand sm:p-4 ${
                on
                  ? `bg-gradient-to-br ${s.tint} ring-2 ${s.ring} shadow-lg -translate-y-0.5 scale-[1.02]`
                  : 'bg-white ring-1 ring-ink/10 hover:-translate-y-0.5 hover:shadow-md hover:ring-violet-brand/30'
              } ${i === categories.length - 1 && categories.length % 2 === 1 ? 'col-span-2' : ''}`}
            >
              <input type="checkbox" className="sr-only" checked={on} onChange={() => toggle(c.id)} />
              <span
                aria-hidden="true"
                className={`text-3xl transition-transform duration-200 group-hover:scale-110 ${on && lastToggled === c.id ? 'animate-wiggle' : ''}`}
              >
                {s.emoji}
              </span>
              <span className="text-[0.95rem] font-bold leading-tight text-ink">{c.label}</span>
              <span className="text-xs leading-snug text-ink-soft">{s.blurb}</span>
              <span
                aria-hidden="true"
                className={`absolute right-2.5 top-2.5 grid size-6 place-items-center rounded-full text-xs font-bold transition-colors ${
                  on ? 'bg-violet-brand text-white' : 'bg-ink/5 text-transparent'
                }`}
              >
                {on && <span className="animate-check">✓</span>}
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
