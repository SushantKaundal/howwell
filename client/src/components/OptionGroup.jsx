/**
 * Accessible single-choice group: native radio inputs styled as large tappable cards.
 * Arrow keys move between options (native radio behaviour).
 */
export function OptionGroup({ name, legend, options, value, onChange, legendClassName = '' }) {
  return (
    <fieldset className="animate-fade-up">
      <legend className={`mb-4 text-xl font-bold leading-snug sm:text-2xl ${legendClassName}`}>{legend}</legend>
      <div className="grid gap-3">
        {options.map((opt, i) => {
          const checked = value === opt.id;
          return (
            <label
              key={opt.id}
              className={`flex min-h-14 cursor-pointer items-center gap-3 rounded-2xl border-2 px-4 py-3 text-base font-medium transition has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-violet-brand ${
                checked ? 'border-violet-brand bg-violet-soft text-violet-deep' : 'border-ink/10 bg-white hover:border-violet-brand/40'
              }`}
            >
              <input
                type="radio"
                name={name}
                value={opt.id}
                checked={checked}
                onChange={() => onChange(opt.id)}
                className="sr-only"
              />
              <span
                aria-hidden="true"
                className={`grid size-8 shrink-0 place-items-center rounded-full text-sm font-bold ${
                  checked ? 'bg-violet-brand text-white' : 'bg-cream-deep text-ink-soft'
                }`}
              >
                {checked ? '✓' : String.fromCharCode(65 + i)}
              </span>
              <span className="break-words">{opt.text}</span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
