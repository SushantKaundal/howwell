export function ProgressBar({ current, total, label = 'Question' }) {
  const pct = Math.round((current / total) * 100);
  return (
    <div>
      <div className="mb-2 flex justify-between text-sm font-medium text-ink-soft">
        <span>
          {label} {current} of {total}
        </span>
        <span aria-hidden="true">{pct}%</span>
      </div>
      <div
        className="h-2.5 overflow-hidden rounded-full bg-violet-soft"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={current}
        aria-label={`${label} ${current} of ${total}`}
      >
        <div className="h-full rounded-full bg-gradient-to-r from-violet-brand to-rose-brand transition-all duration-300" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
