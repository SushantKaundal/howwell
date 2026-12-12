import { GA_MEASUREMENT_ID } from '../config/env.js';

/**
 * Optional analytics adapter. Sends to GA4 only when VITE_GA_MEASUREMENT_ID is set;
 * otherwise it is a no-op. Never send names, answers, owner tokens or private URLs:
 * only whitelisted, non-identifying properties pass through.
 */
export const EVENTS = [
  'landing_view',
  'create_started',
  'quiz_created',
  'share_clicked',
  'attempt_started',
  'attempt_completed',
  'create_from_result',
];
const ALLOWED_PROPS = new Set(['method', 'score_band', 'custom_count', 'page_type', 'variant']);

let initialised = false;

function init() {
  if (initialised || !GA_MEASUREMENT_ID || typeof window === 'undefined') return;
  initialised = true;
  window.dataLayer = window.dataLayer || [];
  window.gtag = function gtag() {
    window.dataLayer.push(arguments);
  };
  window.gtag('js', new Date());
  // Disable automatic page views: they would include private paths. We send sanitised ones.
  window.gtag('config', GA_MEASUREMENT_ID, { send_page_view: false, allow_google_signals: false });
  const s = document.createElement('script');
  s.async = true;
  s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA_MEASUREMENT_ID)}`;
  document.head.appendChild(s);
}

export function sanitizeProps(props = {}) {
  return Object.fromEntries(
    Object.entries(props).filter(([k, v]) => ALLOWED_PROPS.has(k) && ['string', 'number', 'boolean'].includes(typeof v)),
  );
}

/** Replace private identifiers in a path, e.g. /q/abc123/result/xyz -> /q/:slug/result/:attemptId */
export function sanitizePath(pathname) {
  return pathname
    .replace(/^\/q\/[^/]+\/result\/[^/]+/, '/q/:slug/result/:attemptId')
    .replace(/^\/q\/[^/]+/, '/q/:slug')
    .replace(/^\/manage\/[^/]+/, '/manage/:slug');
}

export function track(event, props) {
  if (!EVENTS.includes(event)) return;
  const clean = sanitizeProps(props);
  if (import.meta.env.DEV) console.debug('[analytics]', event, clean);
  if (!GA_MEASUREMENT_ID) return;
  init();
  window.gtag('event', event, clean);
}

export function trackPageView(pathname) {
  if (!GA_MEASUREMENT_ID) return;
  init();
  const path = sanitizePath(pathname);
  window.gtag('event', 'page_view', { page_path: path, page_location: `${window.location.origin}${path}` });
}
