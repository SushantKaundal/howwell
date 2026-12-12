import { useState } from 'react';
import { track } from '../lib/analytics.js';
import { canNativeShare, nativeShare, whatsappHref } from '../lib/share.js';
import { Button } from './Button.jsx';
import { CopyButton } from './CopyButton.jsx';

/** WhatsApp, native share sheet (when available) and copy link. */
export function ShareButtons({ url, text, title, children }) {
  const [hasNative] = useState(canNativeShare);
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <Button
        variant="whatsapp"
        href={whatsappHref(`${text} ${url}`.trim())}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => track('share_clicked', { method: 'whatsapp' })}
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5 fill-current">
          <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2c-1.5 0-3-.4-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.4.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.2-.2-.5-.3z" />
        </svg>
        WhatsApp
      </Button>
      {hasNative && (
        <Button
          variant="secondary"
          onClick={async () => {
            if (await nativeShare({ title, text, url })) track('share_clicked', { method: 'native' });
          }}
        >
          Share…
        </Button>
      )}
      <CopyButton text={url} onCopied={() => track('share_clicked', { method: 'copy' })} />
      {children}
    </div>
  );
}
