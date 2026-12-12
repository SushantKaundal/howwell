import { useState } from 'react';
import { Button } from '../Button.jsx';
import { Card } from '../Card.jsx';
import { CopyButton } from '../CopyButton.jsx';
import { ShareButtons } from '../ShareButtons.jsx';
import { BRAND } from '../../config/brand.js';
import { manageUrl, quizUrl } from '../../lib/share.js';

/** Shown once after publishing: share link + private management (recovery) link. */
export function PublishedPanel({ published, onStartOver }) {
  const [saved, setSaved] = useState(false);
  const url = quizUrl(published.slug);
  const privateUrl = manageUrl(published.slug, published.ownerToken);

  return (
    <div className="grid gap-5 animate-pop">
      <Card className="text-center">
        <p className="text-5xl" aria-hidden="true">🎉</p>
        <h1 className="mt-2 text-3xl font-extrabold">Your quiz is live!</h1>
        <p className="mt-2 text-ink-soft">Send it to friends and see who knows you best.</p>
        <p className="mt-4 break-all rounded-xl bg-cream-deep px-4 py-3 font-mono text-sm" data-testid="share-url">{url}</p>
        <div className="mt-4">
          <ShareButtons url={url} text={BRAND.shareText} title={BRAND.tagline} />
        </div>
      </Card>

      <Card className="border-2 border-rose-brand/40">
        <h2 className="flex items-center gap-2 text-lg font-bold text-rose-brand">
          <span aria-hidden="true">🔑</span> Save your private link
        </h2>
        <p className="mt-2 text-sm text-ink-soft">
          This link lets you see everyone’s scores and delete your quiz. <strong>It’s shown only once</strong> and we can’t recover it. Don’t share it.
        </p>
        <p className="mt-3 break-all rounded-xl bg-rose-soft/60 px-4 py-3 font-mono text-xs" data-testid="manage-url">{privateUrl}</p>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <CopyButton text={privateUrl} label="Copy private link" onCopied={() => setSaved(true)} />
          <Button to={`/manage/${published.slug}#token=${encodeURIComponent(published.ownerToken)}`} variant="secondary">
            Open dashboard
          </Button>
        </div>
        <label className="mt-4 flex items-center gap-2 text-sm font-medium">
          <input type="checkbox" checked={saved} onChange={(e) => setSaved(e.target.checked)} className="size-5 accent-violet-brand" />
          I’ve saved my private link somewhere safe
        </label>
      </Card>

      <div className="grid gap-3 sm:grid-cols-2">
        <Button to={`/q/${published.slug}`} variant="secondary">Preview as a friend</Button>
        <Button variant="ghost" onClick={onStartOver} disabled={!saved} title={saved ? undefined : 'Save your private link first'}>
          Make another quiz
        </Button>
      </div>
    </div>
  );
}
