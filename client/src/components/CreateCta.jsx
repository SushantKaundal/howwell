import { Button } from './Button.jsx';
import { track } from '../lib/analytics.js';

export function CreateCta({ creatorName, source = 'result' }) {
  return (
    <section className="rounded-3xl bg-gradient-to-br from-violet-brand to-rose-brand p-6 text-center text-white shadow-lg animate-fade-up" aria-labelledby="cta-heading">
      <h2 id="cta-heading" className="text-2xl font-extrabold">Your turn! ✨</h2>
      <p className="mt-1 text-white/90">
        Make your own quiz and see if {creatorName ? `${creatorName} knows you` : 'your friends know you'} just as well.
      </p>
      <Button
        to="/create"
        variant="secondary"
        block
        className="mt-4 text-lg"
        onClick={() => source === 'result' && track('create_from_result')}
      >
        Create your own quiz
      </Button>
    </section>
  );
}
