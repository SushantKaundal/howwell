import { useState } from 'react';
import { copyText } from '../lib/share.js';
import { Button } from './Button.jsx';

export function CopyButton({ text, label = 'Copy link', onCopied, variant = 'secondary', ...props }) {
  const [status, setStatus] = useState('idle');
  const handle = async () => {
    const ok = await copyText(text);
    setStatus(ok ? 'copied' : 'failed');
    if (ok) onCopied?.();
    setTimeout(() => setStatus('idle'), 2000);
  };
  return (
    <Button variant={variant} onClick={handle} {...props}>
      <span aria-live="polite">{status === 'copied' ? 'Copied! ✓' : status === 'failed' ? 'Copy failed' : label}</span>
    </Button>
  );
}
