import { useEffect, useRef, useState } from 'react';
import { api } from '../api/client.js';
import { Button } from '../components/Button.jsx';
import { Card } from '../components/Card.jsx';
import { OptionGroup } from '../components/OptionGroup.jsx';
import { ProgressBar } from '../components/ProgressBar.jsx';
import { InlineError, Loading } from '../components/States.jsx';
import { CustomQuestionEditor } from '../components/create/CustomQuestionEditor.jsx';
import { PublishedPanel } from '../components/create/PublishedPanel.jsx';
import { StepIndicator } from '../components/create/StepIndicator.jsx';
import { TopicPicker } from '../components/create/TopicPicker.jsx';
import { DEFAULT_CATEGORIES, styleFor } from '../config/categories.js';
import { LIMITS, QUESTIONS_PER_QUIZ } from '../config/env.js';
import { answeredCount, buildSlots, isComplete, sameTopics, toPayload, useCreateDraft } from '../hooks/useCreateDraft.js';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';
import { track } from '../lib/analytics.js';
import { KEYS, session } from '../lib/storage.js';

const PUBLISHED_KEY = 'knowme:last-published';
const POOL_SIZE = 40;

export default function CreatePage() {
  useDocumentTitle('Create your quiz');
  const [draft, setDraft, resetDraft] = useCreateDraft();
  const [published, setPublished] = useState(() => session.get(PUBLISHED_KEY));
  // Static list first (instant render), then real counts from the API.
  const [categories, setCategories] = useState(DEFAULT_CATEGORIES);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [editingCustom, setEditingCustom] = useState(false);
  const headingRef = useRef(null);

  useEffect(() => {
    api
      .getCategories()
      .then((r) => r.categories.length && setCategories(r.categories))
      .catch(() => {});
  }, []);

  // Move focus to the question heading on step/question change (screen readers + keyboard).
  useEffect(() => {
    headingRef.current?.focus();
  }, [draft.step, draft.index]);

  const update = (patch) => setDraft((d) => ({ ...d, ...(typeof patch === 'function' ? patch(d) : patch) }));

  function submitName(e) {
    e.preventDefault();
    setError('');
    if (!draft.creatorName.trim()) return setError('Please enter your name.');
    update({ step: 'topics' });
  }

  async function startAnswering() {
    setError('');
    const topics = draft.categories;
    if (!topics.length) return setError('Pick at least one topic.');
    // Same topics as before: just continue where the creator left off.
    if (draft.slots.length === QUESTIONS_PER_QUIZ && sameTopics(topics, draft.slotsCategories)) {
      return update({ step: 'questions' });
    }
    setBusy(true);
    try {
      const { questions } = await api.getQuestions({ category: topics, limit: POOL_SIZE });
      const { slots, pool } = buildSlots(draft.slots, questions, topics);
      if (slots.length < QUESTIONS_PER_QUIZ) throw new Error('Not enough questions in these topics. Pick another one too!');
      if (!draft.slots.length) track('create_started');
      update((d) => ({
        step: 'questions',
        index: 0,
        slots,
        pool,
        slotsCategories: topics,
        seen: [...new Set([...d.seen, ...questions.map((q) => q.id)])],
      }));
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function replaceCurrent() {
    setError('');
    const topics = draft.categories;
    const inUse = new Set(draft.slots.map((s) => s.question.id));
    const fits = (q) => !inUse.has(q.id) && (!topics.length || topics.includes(q.category));
    let next = draft.pool.find(fits);
    let pool = draft.pool;
    let seen = draft.seen;
    if (!next) {
      setBusy(true);
      try {
        const exclude = [...new Set([...inUse, ...seen.slice(-150)])].filter((id) => !id.startsWith('custom-'));
        const { questions } = await api.getQuestions({ category: topics, limit: 20, exclude });
        pool = [...pool, ...questions];
        seen = [...seen, ...questions.map((q) => q.id)];
        next = questions.find(fits);
      } catch (err) {
        setError(err.message);
        return;
      } finally {
        setBusy(false);
      }
    }
    if (!next) {
      // Every question in this category has been seen: recycle ones not currently in the quiz.
      const res = await api.getQuestions({ category: topics, limit: 20 }).catch(() => ({ questions: [] }));
      next = res.questions.find(fits);
      if (!next) return setError('You’ve seen every question in your topics. Write your own instead!');
    }
    update((d) => ({
      pool: pool.filter((q) => q.id !== next.id),
      seen,
      slots: d.slots.map((s, i) => (i === d.index ? { question: next, answer: null } : s)),
    }));
  }

  async function publish() {
    if (busy) return; // guard against double submission
    setError('');
    if (!isComplete(draft.slots)) return setError('Answer all 10 questions before publishing.');
    setBusy(true);
    try {
      const result = await api.createQuiz(toPayload(draft.creatorName, draft.slots));
      const record = { slug: result.slug, ownerToken: result.ownerToken };
      session.set(KEYS.ownerToken(result.slug), result.ownerToken);
      session.set(PUBLISHED_KEY, record);
      track('quiz_created', { custom_count: draft.slots.filter((s) => s.question.custom).length });
      resetDraft();
      setPublished(record);
      window.scrollTo({ top: 0 });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  if (published) {
    return (
      <PublishedPanel
        published={published}
        onStartOver={() => {
          session.remove(PUBLISHED_KEY);
          setPublished(null);
        }}
      />
    );
  }

  /* ---------- Step 1: name ---------- */
  if (draft.step === 'name') {
    return (
      <Card className="mt-4 animate-fade-up">
        <StepIndicator current={0} />
        <form onSubmit={submitName} className="grid gap-5" noValidate>
          <div>
            <h1 ref={headingRef} tabIndex={-1} className="text-3xl font-extrabold">
              Let’s make your quiz <span className="inline-block origin-[70%_70%] animate-wave" aria-hidden="true">👋</span>
            </h1>
            <p className="mt-2 text-ink-soft">You’ll answer 10 questions about yourself. Friends then try to guess your answers.</p>
          </div>
          <div>
            <label htmlFor="creatorName" className="mb-1 block font-semibold">Your name</label>
            <input
              id="creatorName"
              value={draft.creatorName}
              onChange={(e) => update({ creatorName: e.target.value })}
              maxLength={LIMITS.creatorName}
              autoComplete="given-name"
              placeholder="e.g. Asha"
              className="w-full rounded-xl border-2 border-ink/10 bg-white px-4 py-3 text-lg focus:border-violet-brand"
              required
            />
            <p className="mt-1 text-xs text-ink-soft">Shown publicly on your quiz. A first name or nickname is best.</p>
          </div>
          <InlineError>{error}</InlineError>
          <Button type="submit" block disabled={!draft.creatorName.trim()}>
            Next: choose topics →
          </Button>
        </form>
      </Card>
    );
  }

  /* ---------- Step 1b: topics (multi-select) ---------- */
  if (draft.step === 'topics') {
    const ready = draft.categories.length > 0;
    return (
      <Card className="mt-4 animate-fade-up">
        <StepIndicator current={1} />
        <div className="mb-5">
          <h1 ref={headingRef} tabIndex={-1} className="text-2xl font-extrabold leading-tight sm:text-3xl">
            Hi <span className="bg-gradient-to-r from-violet-brand to-rose-brand bg-clip-text text-transparent">{draft.creatorName.trim()}</span>! What’s your quiz about?
          </h1>
          <p className="mt-2 text-ink-soft">Pick one or more topics. We’ll mix questions from each one.</p>
        </div>
        <TopicPicker
          categories={categories}
          selected={draft.categories}
          onChange={(next) => {
            setError('');
            update({ categories: next });
          }}
        />
        <InlineError>{error}</InlineError>
        <div className="mt-6 grid grid-cols-[auto_1fr] gap-3">
          <Button variant="secondary" onClick={() => update({ step: 'name' })} disabled={busy}>
            Back
          </Button>
          <Button
            onClick={startAnswering}
            disabled={busy || !ready}
            className={ready && !busy ? 'bg-[linear-gradient(110deg,#6d28d9_35%,#a855f7_50%,#6d28d9_65%)] bg-[length:200%_100%] animate-shine' : ''}
          >
            {busy ? 'Picking questions…' : draft.slots.length && sameTopics(draft.categories, draft.slotsCategories) ? 'Continue →' : 'Create my quiz →'}
          </Button>
        </div>
      </Card>
    );
  }

  /* ---------- Step 3: preview ---------- */
  if (draft.step === 'preview') {
    return (
      <div className="grid gap-4 animate-fade-up">
        <div>
          <h1 ref={headingRef} tabIndex={-1} className="text-3xl font-extrabold">Preview your quiz</h1>
          <p className="mt-1 text-ink-soft">
            {draft.creatorName.trim()}, check your answers. Friends won’t see them.
          </p>
        </div>
        <ol className="grid gap-3">
          {draft.slots.map((s, i) => (
            <li key={s.question.id}>
              <Card className="flex items-start gap-3 !p-4">
                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-violet-soft text-sm font-bold text-violet-deep">{i + 1}</span>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{s.question.text}</p>
                  <p className="mt-1 text-sm text-ink-soft">
                    Your answer:{' '}
                    <strong className="text-violet-deep">{s.question.options.find((o) => o.id === s.answer)?.text ?? '— not answered'}</strong>
                  </p>
                </div>
                <Button variant="ghost" className="!min-h-10 !px-3 !py-1.5 text-sm" onClick={() => update({ step: 'questions', index: i })} aria-label={`Edit question ${i + 1}`}>
                  Edit
                </Button>
              </Card>
            </li>
          ))}
        </ol>
        <InlineError>{error}</InlineError>
        <div className="sticky bottom-3 grid gap-3 rounded-3xl bg-cream/90 p-2 backdrop-blur sm:grid-cols-2">
          <Button variant="secondary" onClick={() => update({ step: 'questions', index: QUESTIONS_PER_QUIZ - 1 })}>Back</Button>
          <Button onClick={publish} disabled={busy || !isComplete(draft.slots)}>
            {busy ? 'Publishing…' : 'Publish quiz'}
          </Button>
        </div>
        <button type="button" className="mx-auto text-sm text-ink-soft underline" onClick={() => window.confirm('Discard this quiz and start over?') && resetDraft()}>
          Start over
        </button>
      </div>
    );
  }

  /* ---------- Step 2: questions ---------- */
  const slot = draft.slots[draft.index];
  if (!slot) return <Loading />;
  const isLast = draft.index === QUESTIONS_PER_QUIZ - 1;

  return (
    <div className="grid gap-4">
      <ProgressBar current={draft.index + 1} total={QUESTIONS_PER_QUIZ} />
      <Card>
        <h1 ref={headingRef} tabIndex={-1} className="sr-only">
          Question {draft.index + 1} of {QUESTIONS_PER_QUIZ}
        </h1>
        {editingCustom ? (
          <CustomQuestionEditor
            initial={slot}
            onCancel={() => setEditingCustom(false)}
            onSave={(next) => {
              update((d) => ({ slots: d.slots.map((s, i) => (i === d.index ? next : s)) }));
              setEditingCustom(false);
            }}
          />
        ) : (
          <>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-semibold uppercase tracking-wide text-rose-brand">
                {slot.question.custom ? 'Your own question' : 'Pick your answer'}
              </p>
              {!slot.question.custom && slot.question.category && (
                <span key={slot.question.id} className="inline-flex items-center gap-1 rounded-full bg-violet-soft px-2.5 py-1 text-xs font-semibold text-violet-deep animate-pop">
                  <span aria-hidden="true">{styleFor(slot.question.category).emoji}</span>
                  {styleFor(slot.question.category).label}
                </span>
              )}
            </div>
            <OptionGroup
              key={slot.question.id}
              name={`create-${slot.question.id}`}
              legend={slot.question.text}
              options={slot.question.options}
              value={slot.answer}
              onChange={(answer) => update((d) => ({ slots: d.slots.map((s, i) => (i === d.index ? { ...s, answer } : s)) }))}
            />
            <div className="mt-5 grid gap-2 border-t border-ink/5 pt-4">
              <div className="flex flex-wrap items-center gap-2">
                <Button variant="secondary" className="!min-h-10 flex-1 !py-2 text-sm" onClick={replaceCurrent} disabled={busy}>
                  {busy ? 'Finding…' : '↻ Skip / replace'}
                </Button>
                <Button variant="secondary" className="!min-h-10 flex-1 !py-2 text-sm" onClick={() => setEditingCustom(true)}>
                  ✎ {slot.question.custom ? 'Edit my question' : 'Write my own'}
                </Button>
              </div>
              <button
                type="button"
                onClick={() => update({ step: 'topics' })}
                className="flex flex-wrap items-center justify-center gap-1 rounded-xl px-2 py-1.5 text-xs text-ink-soft transition hover:bg-violet-soft/50"
              >
                <span>Topics:</span>
                {draft.categories.map((id) => (
                  <span key={id} aria-hidden="true">{styleFor(id).emoji}</span>
                ))}
                <span className="sr-only">{draft.categories.map((id) => styleFor(id).label).join(', ')}</span>
                <span className="font-semibold text-violet-deep underline">Change</span>
              </button>
            </div>
          </>
        )}
        <InlineError>{error}</InlineError>
      </Card>

      {!editingCustom && (
        <div className="grid grid-cols-2 gap-3">
          <Button
            variant="secondary"
            onClick={() => (draft.index === 0 ? update({ step: 'topics' }) : update((d) => ({ index: d.index - 1 })))}
          >
            Back
          </Button>
          <Button
            disabled={!slot.answer}
            onClick={() => {
              setError('');
              if (isLast) update({ step: 'preview' });
              else update((d) => ({ index: d.index + 1 }));
            }}
          >
            {isLast ? 'Preview' : 'Next'}
          </Button>
        </div>
      )}
      <p className="text-center text-sm text-ink-soft" aria-live="polite">
        {answeredCount(draft.slots)} of {QUESTIONS_PER_QUIZ} answered · progress saved on this device
      </p>
    </div>
  );
}
