import { useEffect } from 'react';
import { LANDING_VARIANTS } from '../config/landing.js';
import { Button } from '../components/Button.jsx';
import { Card } from '../components/Card.jsx';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';
import { track } from '../lib/analytics.js';

const steps = [
  { emoji: '✍️', title: 'Answer 10 questions', text: 'Pick from 500 fun questions or write your own.' },
  { emoji: '🔗', title: 'Share your link', text: 'Send it on WhatsApp, Instagram or anywhere.' },
  { emoji: '🏆', title: 'See who wins', text: 'Friends get a score and join your leaderboard.' },
];

export default function HomePage({ variant = 'default' }) {
  const copy = LANDING_VARIANTS[variant] ?? LANDING_VARIANTS.default;
  useDocumentTitle(copy.docTitle, copy.intro);
  useEffect(() => track('landing_view', { variant }), [variant]);

  return (
    <div className="grid gap-8 pt-4 sm:pt-10">
      <section className="text-center animate-fade-up">
        <p className="mx-auto inline-block rounded-full bg-rose-soft px-4 py-1.5 text-sm font-semibold text-rose-brand">{copy.eyebrow}</p>
        <h1 className="mt-5 text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl">
          <span className="bg-gradient-to-r from-violet-brand to-rose-brand bg-clip-text text-transparent">{copy.title}</span>
        </h1>
        <p className="mx-auto mt-4 max-w-lg text-lg text-ink-soft">{copy.intro}</p>
        <div className="mx-auto mt-8 max-w-sm">
          <Button to="/create" block className="text-lg">
            Create your quiz
          </Button>
          <p className="mt-3 text-sm text-ink-soft">No account, email or phone number needed.</p>
        </div>
      </section>

      <section aria-labelledby="how-heading">
        <h2 id="how-heading" className="mb-4 text-center text-2xl font-bold">How it works</h2>
        <ol className="grid gap-3 sm:grid-cols-3">
          {steps.map((s, i) => (
            <li key={s.title}>
              <Card className="h-full text-center">
                <p className="text-4xl" aria-hidden="true">{s.emoji}</p>
                <h3 className="mt-2 font-bold">
                  <span className="sr-only">Step {i + 1}: </span>
                  {s.title}
                </h3>
                <p className="mt-1 text-sm text-ink-soft">{s.text}</p>
              </Card>
            </li>
          ))}
        </ol>
      </section>

      <Card className="bg-gradient-to-br from-violet-brand to-rose-brand text-center text-white ring-0">
        <h2 className="text-2xl font-bold">Ready to be tested?</h2>
        <p className="mt-2 text-white/90">It’s a fun challenge — not a measure of friendship.</p>
        <Button to="/create" variant="secondary" className="mt-5">
          Start now
        </Button>
      </Card>
    </div>
  );
}
