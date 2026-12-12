import { useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { api } from '../api/client.js';
import { Button } from '../components/Button.jsx';
import { Card } from '../components/Card.jsx';
import { ShareButtons } from '../components/ShareButtons.jsx';
import { ErrorState, InlineError, Loading } from '../components/States.jsx';
import { BRAND } from '../config/brand.js';
import { useApi } from '../hooks/useApi.js';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';
import { KEYS, session } from '../lib/storage.js';
import { quizUrl } from '../lib/share.js';

/**
 * Read the owner token from the URL fragment (never sent to servers or analytics),
 * move it into sessionStorage, and strip it from the address bar.
 */
function takeTokenFromFragment(slug) {
  const params = new URLSearchParams(window.location.hash.slice(1));
  const token = params.get('token');
  if (token) {
    session.set(KEYS.ownerToken(slug), token);
    window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search);
  }
  return token || session.get(KEYS.ownerToken(slug));
}

function extractToken(input) {
  const value = input.trim();
  const match = /#token=([^&\s]+)/.exec(value);
  return match ? decodeURIComponent(match[1]) : value;
}

const formatDate = (iso) => new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });

export default function ManagePage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const [token, setToken] = useState(() => takeTokenFromFragment(slug));
  const [tokenInput, setTokenInput] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const [deleted, setDeleted] = useState(false);
  useDocumentTitle('Manage your quiz');

  const state = useApi(
    (signal) =>
      token
        ? api.getManage(slug, token, { signal }).catch((error) => {
            // Forget a token the server rejects so the creator can paste the right link.
            if (error.status === 401 || error.status === 403) session.remove(KEYS.ownerToken(slug));
            throw error;
          })
        : Promise.resolve(null),
    [slug, token],
  );
  const authFailed = state.error && (state.error.status === 401 || state.error.status === 403);

  async function doDelete() {
    setDeleting(true);
    setDeleteError('');
    try {
      await api.deleteQuiz(slug, token);
      session.remove(KEYS.ownerToken(slug));
      session.remove('knowme:last-published');
      setDeleted(true);
    } catch (err) {
      setDeleteError(err.message);
    } finally {
      setDeleting(false);
    }
  }

  if (deleted) {
    return (
      <Card className="mt-4 text-center animate-pop">
        <p className="text-5xl" aria-hidden="true">🗑️</p>
        <h1 className="mt-2 text-2xl font-bold">Quiz deleted</h1>
        <p className="mt-2 text-ink-soft">Your quiz, all attempts and the leaderboard have been permanently removed.</p>
        <Button className="mt-6" block onClick={() => navigate('/create')}>Create a new quiz</Button>
      </Card>
    );
  }

  if (!token || authFailed) {
    return (
      <Card className="mt-4 animate-fade-up">
        <h1 className="text-2xl font-bold">Manage your quiz</h1>
        <p className="mt-2 text-ink-soft">Paste the private link you saved when you created the quiz.</p>
        <form
          className="mt-4 grid gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            const t = extractToken(tokenInput);
            if (!t) return;
            session.set(KEYS.ownerToken(slug), t);
            if (t === token) state.retry();
            else setToken(t);
          }}
        >
          <label htmlFor="token" className="font-semibold">Private link or key</label>
          <input
            id="token"
            value={tokenInput}
            onChange={(e) => setTokenInput(e.target.value)}
            autoComplete="off"
            spellCheck={false}
            className="w-full rounded-xl border-2 border-ink/10 bg-white px-4 py-3 font-mono text-sm focus:border-violet-brand"
          />
          <InlineError>{authFailed ? 'That private link or key isn’t valid for this quiz.' : ''}</InlineError>
          <Button type="submit" block>Open dashboard</Button>
        </form>
      </Card>
    );
  }

  if (state.loading) return <Loading label="Loading your dashboard…" />;
  if (state.error) return <div className="pt-6"><ErrorState error={state.error} onRetry={state.retry} /></div>;
  const { data } = state;
  if (!data) return null;
  const url = quizUrl(slug);

  return (
    <div className="grid gap-5 pt-2">
      <Card>
        <p className="text-sm font-semibold uppercase tracking-wide text-rose-brand">Private dashboard</p>
        <h1 className="mt-1 text-2xl font-extrabold">{data.creatorName}’s quiz</h1>
        <p className="mt-1 text-sm text-ink-soft">Created {formatDate(data.createdAt)}</p>
        <dl className="mt-4 grid grid-cols-2 gap-3 text-center">
          <div className="rounded-2xl bg-violet-soft p-4">
            <dt className="text-sm text-ink-soft">Players</dt>
            <dd className="text-3xl font-black text-violet-deep">{data.stats.totalAttempts}</dd>
          </div>
          <div className="rounded-2xl bg-rose-soft p-4">
            <dt className="text-sm text-ink-soft">Average score</dt>
            <dd className="text-3xl font-black text-rose-brand">{data.stats.averageScore ?? '–'}</dd>
          </div>
        </dl>
        <p className="mt-4 break-all rounded-xl bg-cream-deep px-4 py-3 font-mono text-sm">{url}</p>
        <div className="mt-3">
          <ShareButtons url={url} text={BRAND.shareText} title={BRAND.tagline} />
        </div>
      </Card>

      <Card>
        <h2 className="mb-3 text-lg font-bold">Attempts</h2>
        {data.attempts.length === 0 ? (
          <p className="rounded-2xl bg-cream-deep/60 px-4 py-6 text-center text-ink-soft">No one has played yet. Share your link to get started!</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-ink-soft">
                <tr>
                  <th scope="col" className="py-2 pr-2 font-semibold">Nickname</th>
                  <th scope="col" className="py-2 pr-2 font-semibold">Score</th>
                  <th scope="col" className="py-2 font-semibold">When</th>
                </tr>
              </thead>
              <tbody>
                {data.attempts.map((a) => (
                  <tr key={a.attemptId} className="border-t border-ink/5">
                    <td className="max-w-[10rem] truncate py-2.5 pr-2 font-medium">{a.nickname}</td>
                    <td className="py-2.5 pr-2 font-bold tabular-nums text-violet-deep">{a.score}/{a.total}</td>
                    <td className="py-2.5 text-ink-soft">{formatDate(a.submittedAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Card>
        <details>
          <summary className="cursor-pointer text-lg font-bold">Your questions & answers</summary>
          <ol className="mt-3 grid gap-3">
            {data.questions.map((q, i) => (
              <li key={q.id} className="rounded-2xl bg-cream-deep/50 p-3">
                <p className="font-semibold">{i + 1}. {q.text}</p>
                <p className="mt-1 text-sm text-ink-soft">
                  Your answer: <strong className="text-violet-deep">{q.options.find((o) => o.id === q.correctOptionId)?.text}</strong>
                </p>
              </li>
            ))}
          </ol>
        </details>
      </Card>

      <Card className="border-2 border-rose-brand/30">
        <h2 className="text-lg font-bold text-rose-brand">Delete quiz</h2>
        <p className="mt-1 text-sm text-ink-soft">Permanently removes your quiz, all attempts and the leaderboard. The share link will stop working. This can’t be undone.</p>
        <InlineError>{deleteError}</InlineError>
        {confirmDelete ? (
          <div className="mt-4 grid grid-cols-2 gap-3">
            <Button variant="secondary" onClick={() => setConfirmDelete(false)} disabled={deleting}>Cancel</Button>
            <Button variant="rose" onClick={doDelete} disabled={deleting}>{deleting ? 'Deleting…' : 'Yes, delete'}</Button>
          </div>
        ) : (
          <Button variant="danger" className="mt-4" block onClick={() => setConfirmDelete(true)}>Delete this quiz</Button>
        )}
      </Card>
    </div>
  );
}
