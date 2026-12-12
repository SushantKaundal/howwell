const STEPS = ['Your name', 'Topics', 'Answer'];

/** Compact 3-step indicator for the start of the create flow. */
export function StepIndicator({ current }) {
  return (
    <ol className="mb-5 flex items-center gap-2" aria-label="Quiz setup steps">
      {STEPS.map((label, i) => {
        const state = i < current ? 'done' : i === current ? 'current' : 'todo';
        return (
          <li key={label} className="flex flex-1 items-center gap-2" aria-current={state === 'current' ? 'step' : undefined}>
            <span
              className={`grid size-7 shrink-0 place-items-center rounded-full text-xs font-bold transition-all duration-300 ${
                state === 'done'
                  ? 'bg-violet-brand text-white'
                  : state === 'current'
                    ? 'bg-gradient-to-br from-violet-brand to-rose-brand text-white shadow-md shadow-violet-brand/30 scale-110'
                    : 'bg-violet-soft text-violet-deep/60'
              }`}
            >
              {state === 'done' ? '✓' : i + 1}
            </span>
            <span className={`hidden text-sm font-semibold min-[400px]:inline ${state === 'todo' ? 'text-ink-soft/60' : 'text-ink'}`}>{label}</span>
            {i < STEPS.length - 1 && (
              <span className="h-0.5 flex-1 overflow-hidden rounded-full bg-violet-soft" aria-hidden="true">
                <span className={`block h-full bg-violet-brand transition-all duration-500 ${i < current ? 'w-full' : 'w-0'}`} />
              </span>
            )}
          </li>
        );
      })}
    </ol>
  );
}
