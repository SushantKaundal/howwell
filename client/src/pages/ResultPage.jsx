import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { api } from '../api/client.js';
import { Button } from '../components/Button.jsx';
import { Card } from '../components/Card.jsx';
import { CreateCta } from '../components/CreateCta.jsx';
import { LeaderboardList } from '../components/LeaderboardList.jsx';
import { ShareButtons } from '../components/ShareButtons.jsx';
import { ErrorState, Loading } from '../components/States.jsx';
import { BRAND } from '../config/brand.js';
import { useApi } from '../hooks/useApi.js';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';
import { track } from '../lib/analytics.js';
import { feedbackFor } from '../lib/feedback.js';
import { renderScoreCard, downloadBlob } from '../lib/scoreCard.js';
import { quizUrl, scoreText } from '../lib/share.js';

export default function ResultPage() {
  const { slug, attemptId } = useParams();
  const { data, error, loading, retry } = useApi(
    (signal) => Promise.all([api.getAttempt(slug, attemptId, { signal }), api.getLeaderboard(slug, { limit: 20 }, { signal })]),
    [slug, attemptId],
  );
  const [cardStatus, setCardStatus] = useState('');
  useDocumentTitle('Your score');

  if (loading) return <Loading label="Loading your score…" />;
  if (error) return <div className="pt-6"><ErrorState error={error} onRetry={retry} notFoundTitle="Result not found" /></div>;

  const [result, board] = data;
  const fb = feedbackFor(result.score, result.total);
  const url = quizUrl(slug);

  async function downloadCard() {
    setCardStatus('Creating your card…');
    try {
      const blob = await renderScoreCard({ ...result, host: window.location.host });
      if (!blob) throw new Error('canvas');
      track('share_clicked', { method: 'score_card' });
      const file = new File([blob], `${BRAND.name.toLowerCase()}-score.png`, { type: 'image/png' });
      downloadBlob(blob, file.name);
      setCardStatus('Score card downloaded!');
    } catch {
      setCardStatus('Sorry, we couldn’t create the image on this device.');
    }
  }

  return (
    <div className="grid gap-5 pt-2">
      <Card className="text-center animate-pop">
        <p className="text-sm font-semibold uppercase tracking-wide text-rose-brand">{result.nickname} × {result.creatorName}</p>
        <p className="mt-2 text-6xl" aria-hidden="true">{fb.emoji}</p>
        <h1 className="mt-1 text-3xl font-extrabold">{fb.title}</h1>
        <p className="mt-3 text-7xl font-black tabular-nums text-violet-brand" data-testid="score">
          {result.score}<span className="text-4xl text-ink-soft">/{result.total}</span>
        </p>
        <p className="mt-1 text-lg font-bold text-rose-brand">{result.percentage}%</p>
        <p className="mt-2 text-ink-soft">{fb.line}</p>
        <p className="mt-3 inline-block rounded-full bg-violet-soft px-4 py-1.5 text-sm font-semibold text-violet-deep">
          Rank #{result.rank} of {board.totalAttempts}
        </p>
      </Card>

      <CreateCta creatorName={result.creatorName} />

      <Card>
        <h2 className="mb-3 text-lg font-bold">Challenge your friends</h2>
        <ShareButtons url={url} text={scoreText(result)} title={BRAND.tagline}>
          <Button variant="secondary" onClick={downloadCard}>Download score card</Button>
        </ShareButtons>
        <p className="mt-2 text-center text-sm text-ink-soft" aria-live="polite">{cardStatus}</p>
      </Card>

      <Card>
        <div className="mb-3 flex items-baseline justify-between gap-2">
          <h2 className="text-lg font-bold">Leaderboard</h2>
          <Link to={`/q/${slug}/leaderboard`} className="text-sm font-semibold text-violet-deep underline">See all</Link>
        </div>
        <LeaderboardList entries={board.entries} highlightRank={result.rank} />
      </Card>

      <p className="text-center text-xs text-ink-soft">Just for fun — scores don’t measure how close you are. 💜</p>
    </div>
  );
}
