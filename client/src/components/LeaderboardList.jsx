const medals = { 1: '🥇', 2: '🥈', 3: '🥉' };

export function LeaderboardList({ entries, highlightRank }) {
  if (!entries.length) {
    return (
      <div className="rounded-2xl bg-cream-deep/60 px-4 py-8 text-center text-ink-soft">
        <p className="text-3xl" aria-hidden="true">🎈</p>
        <p className="mt-2 font-medium">No one has played yet. Be the first!</p>
      </div>
    );
  }
  return (
    <ol className="grid gap-2" aria-label="Leaderboard">
      {entries.map((e) => {
        const me = e.rank === highlightRank;
        return (
          <li
            key={e.rank}
            className={`flex items-center gap-3 rounded-2xl px-4 py-3 ${me ? 'bg-violet-soft ring-2 ring-violet-brand' : 'bg-cream-deep/50'}`}
          >
            <span className="w-8 text-center font-bold text-ink-soft">
              {medals[e.rank] ? <span aria-label={`Rank ${e.rank}`}>{medals[e.rank]}</span> : `#${e.rank}`}
            </span>
            <span className="min-w-0 flex-1 truncate font-semibold">
              {e.nickname}
              {me && <span className="ml-2 rounded-full bg-violet-brand px-2 py-0.5 text-xs text-white">You</span>}
            </span>
            <span className="font-bold tabular-nums text-violet-deep">
              {e.score}/{e.total}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
