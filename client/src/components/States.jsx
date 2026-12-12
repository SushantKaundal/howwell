import { Button } from './Button.jsx';
import { Card } from './Card.jsx';

export function Loading({ label = 'Loading…' }) {
  return (
    <div role="status" aria-live="polite" className="flex flex-col items-center gap-3 py-16 text-ink-soft">
      <span className="size-9 animate-spin rounded-full border-4 border-violet-soft border-t-violet-brand motion-reduce:animate-none" aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}

export function ErrorState({ error, onRetry, notFoundTitle = 'Quiz not found', notFoundText }) {
  if (error?.isNotFound) {
    return (
      <Card className="text-center animate-fade-up">
        <p className="text-5xl" aria-hidden="true">🔍</p>
        <h1 className="mt-3 text-2xl font-bold">{notFoundTitle}</h1>
        <p className="mt-2 text-ink-soft">
          {notFoundText || 'This link is invalid, or the creator deleted the quiz.'}
        </p>
        <Button to="/create" className="mt-6" block>
          Create your own quiz
        </Button>
      </Card>
    );
  }
  return (
    <Card className="text-center animate-fade-up" role="alert">
      <p className="text-5xl" aria-hidden="true">😕</p>
      <h1 className="mt-3 text-xl font-bold">{error?.isNetwork ? 'Connection problem' : 'Something went wrong'}</h1>
      <p className="mt-2 text-ink-soft">{error?.message || 'Please try again.'}</p>
      {onRetry && (
        <Button onClick={onRetry} className="mt-6" block>
          Try again
        </Button>
      )}
    </Card>
  );
}

export function InlineError({ children }) {
  if (!children) return null;
  return (
    <p role="alert" className="mt-3 rounded-xl bg-rose-soft px-4 py-3 text-sm font-medium text-rose-brand">
      {children}
    </p>
  );
}
