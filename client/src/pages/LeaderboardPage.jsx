import { useState } from 'react';
import { useParams } from 'react-router';
import { api } from '../api/client.js';
import { Button } from '../components/Button.jsx';
import { Card } from '../components/Card.jsx';
import { CreateCta } from '../components/CreateCta.jsx';
import { LeaderboardList } from '../components/LeaderboardList.jsx';
import { ErrorState, InlineError, Loading } from '../components/States.jsx';
import { useApi } from '../hooks/useApi.js';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';

const PAGE = 20;

export default function LeaderboardPage() {
  const { slug } = useParams();
  const { data, error, loading, retry, setData } = useApi((signal) => api.getLeaderboard(slug, { limit: PAGE }, { signal }), [slug]);
  const [moreError, setMoreError] = useState('');
  const [loadingMore, setLoadingMore] = useState(false);
  useDocumentTitle('Leaderboard');

  if (loading) return <Loading label="Loading leaderboard…" />;
  if (error) return <div className="pt-6"><ErrorState error={error} onRetry={retry} /></div>;

  async function loadMore() {
    setLoadingMore(true);
    setMoreError('');
    try {
      const next = await api.getLeaderboard(slug, { offset: data.entries.length, limit: PAGE });
      setData((d) => ({ ...next, entries: [...d.entries, ...next.entries] }));
    } catch (err) {
      setMoreError(err.message);
    } finally {
      setLoadingMore(false);
    }
  }

  return (
    <div className="grid gap-5 pt-2">
      <Card>
        <h1 className="text-2xl font-extrabold">{data.creatorName}’s leaderboard</h1>
        <p className="mb-4 mt-1 text-ink-soft">{data.totalAttempts} {data.totalAttempts === 1 ? 'player' : 'players'} so far</p>
        <LeaderboardList entries={data.entries} />
        <InlineError>{moreError}</InlineError>
        {data.hasMore && (
          <Button variant="secondary" block className="mt-4" onClick={loadMore} disabled={loadingMore}>
            {loadingMore ? 'Loading…' : 'Show more'}
          </Button>
        )}
        <Button to={`/q/${slug}`} block className="mt-4">Take the quiz</Button>
      </Card>
      <CreateCta source="leaderboard" />
    </div>
  );
}
