import { useEffect } from 'react';
import { BRAND } from '../config/brand.js';

export function useDocumentTitle(title, description) {
  useEffect(() => {
    document.title = title ? `${title} · ${BRAND.name}` : `${BRAND.name} — ${BRAND.tagline}`;
    if (description) document.querySelector('meta[name="description"]')?.setAttribute('content', description);
  }, [title, description]);
}
