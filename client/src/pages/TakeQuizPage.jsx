import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { api } from '../api/client.js';
import { Button } from '../components/Button.jsx';
import { Card } from '../components/Card.jsx';
import { OptionGroup } from '../components/OptionGroup.jsx';
import { ProgressBar } from '../components/ProgressBar.jsx';
import { ErrorState, InlineError, Loading } from '../components/States.jsx';
import { LIMITS } from '../config/env.js';
import { useApi } from '../hooks/useApi.js';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';
import { track } from '../lib/analytics.js';
import { newIdempotencyKey } from '../lib/ids.js';
import { KEYS, local, session } from '../lib/storage.js';

/** Attempt state lives in sessionStorage so a refresh or network retry keeps answers and the idempotency key. */
function loadAttempt(slug) {
  const saved = session.get(KEYS.attempt(slug));
  if (saved && typeof saved.idempotencyKey === 'string' && saved.answers && typeof saved.answers === 'object') return saved;
  return null;
}

export default function TakeQuizPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { data: quiz, error, loading, retry } = useApi((signal) => api.getQuiz(slug, { signal }), [slug]);
  const [attempt, setAttempt] = useState(() => loadAttempt(slug));
  const [nickname, setNickname] = useState(() => attempt?.nickname ?? local.get(KEYS.lastNickname, ''));
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const headingRef = useRef(null);
  const submittingRef = useRef(false);

  useDocumentTitle(quiz ? `How well do you know ${quiz.creatorName}?` : 'Quiz');

  useEffect(() => {
    if (attempt) session.set(KEYS.attempt(slug), attempt);
  }, [attempt, slug]);

  const started = attempt !== null;
  const currentIndex = attempt?.index;
  useEffect(() => {
    headingRef.current?.focus();
  }, [started, currentIndex]);

  if (loading) return <Loading label="Loading quiz…" />;
  if (error) return <div className="pt-6"><ErrorState error={error} onRetry={retry} /></div>;

  const total = quiz.questions.length;

  function begin(e) {
    e.preventDefault();
    const name = nickname.trim();
    if (!name) return setSubmitError('Please enter a nickname.');
    setSubmitError('');
    local.set(KEYS.lastNickname, name);
    track('attempt_started');
    setAttempt({ nickname: name, index: 0, answers: {}, idempotencyKey: newIdempotencyKey() });
  }

  async function submit() {
    if (submittingRef.current) return; // prevent accidental duplicate submissions
    const answers = quiz.questions.map((q) => ({ questionId: q.id, optionId: attempt.answers[q.id] }));
    if (answers.some((a) => !a.optionId)) {
      const firstMissing = quiz.questions.findIndex((q) => !attempt.answers[q.id]);
      setAttempt((a) => ({ ...a, index: firstMissing }));
      return setSubmitError('Please answer every question.');
    }
    submittingRef.current = true;
    setSubmitting(true);
    setSubmitError('');
    try {
      const result = await api.submitAttempt(slug, { nickname: attempt.nickname, answers, idempotencyKey: attempt.idempotencyKey });
      track('attempt_completed', { score_band: result.percentage >= 80 ? 'high' : result.percentage >= 40 ? 'mid' : 'low' });
      session.remove(KEYS.attempt(slug));
      navigate(`/q/${slug}/result/${result.attemptId}`, { replace: true });
    } catch (err) {
      // Keep the same idempotency key so a retry never creates a duplicate attempt.
      setSubmitError(err.message);
      submittingRef.current = false;
      setSubmitting(false);
    }
  }

  /* ---------- Intro ---------- */
  if (!attempt) {
    return (
      <Card className="mt-4 animate-fade-up">
        <form onSubmit={begin} className="grid gap-5" noValidate>
          <div className="text-center">
            <p className="text-5xl" aria-hidden="true">🤔</p>
            <h1 ref={headingRef} tabIndex={-1} className="mt-2 text-3xl font-extrabold leading-tight">
              How well do you know <span className="text-violet-brand">{quiz.creatorName}</span>?
            </h1>
            <p className="mt-2 text-ink-soft">{total} questions · guess what {quiz.creatorName} answered</p>
          </div>
          <div>
            <label htmlFor="nickname" className="mb-1 block font-semibold">Your nickname</label>
            <input
              id="nickname"
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              maxLength={LIMITS.nickname}
              autoComplete="nickname"
              placeholder="e.g. Ravi"
              className="w-full rounded-xl border-2 border-ink/10 bg-white px-4 py-3 text-lg focus:border-violet-brand"
            />
            <p className="mt-1 text-xs text-ink-soft">Shown publicly on the leaderboard with your score.</p>
          </div>
          <InlineError>{submitError}</InlineError>
          <Button type="submit" block>Start quiz</Button>
          <Link to={`/q/${slug}/leaderboard`} className="text-center text-sm font-semibold text-violet-deep underline">
            See the leaderboard
          </Link>
        </form>
      </Card>
    );
  }

  /* ---------- Questions ---------- */
  const index = Math.min(attempt.index, total - 1);
  const question = quiz.questions[index];
  const selected = attempt.answers[question.id] ?? null;
  const isLast = index === total - 1;

  return (
    <div className="grid gap-4">
      <ProgressBar current={index + 1} total={total} />
      <Card>
        <h1 ref={headingRef} tabIndex={-1} className="mb-3 text-sm font-semibold uppercase tracking-wide text-rose-brand">
          What did {quiz.creatorName} pick?
        </h1>
        <OptionGroup
          key={question.id}
          name={`take-${question.id}`}
          legend={question.text}
          options={question.options}
          value={selected}
          onChange={(optionId) => {
            setSubmitError('');
            setAttempt((a) => ({ ...a, answers: { ...a.answers, [question.id]: optionId } }));
          }}
        />
        <InlineError>{submitError}</InlineError>
      </Card>
      <div className="grid grid-cols-2 gap-3">
        <Button variant="secondary" disabled={index === 0 || submitting} onClick={() => setAttempt((a) => ({ ...a, index: index - 1 }))}>
          Back
        </Button>
        {isLast ? (
          <Button variant="rose" disabled={!selected || submitting} onClick={submit}>
            {submitting ? 'Submitting…' : submitError ? 'Retry submit' : 'Submit answers'}
          </Button>
        ) : (
          <Button disabled={!selected} onClick={() => setAttempt((a) => ({ ...a, index: index + 1 }))}>
            Next
          </Button>
        )}
      </div>
    </div>
  );
}
