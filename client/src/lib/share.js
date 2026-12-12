import { BRAND } from '../config/brand.js';

export const quizUrl = (slug) => `${window.location.origin}/q/${slug}`;
export const manageUrl = (slug, token) => `${window.location.origin}/manage/${slug}#token=${encodeURIComponent(token)}`;

export const whatsappHref = (text) => `https://wa.me/?text=${encodeURIComponent(text)}`;

/** Score share message; the quiz URL is appended by the share buttons. */
export const scoreText = ({ score, total, creatorName }) =>
  `I scored ${score}/${total} on ${creatorName}'s quiz! ${BRAND.tagline} Can you beat me?`;

export const canNativeShare = () => typeof navigator !== 'undefined' && typeof navigator.share === 'function';

/** Returns true if shared, false if the user cancelled or sharing is unavailable. */
export async function nativeShare(data) {
  if (!canNativeShare()) return false;
  try {
    await navigator.share(data);
    return true;
  } catch {
    return false;
  }
}

export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Fallback for older browsers / insecure contexts.
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    let ok;
    try {
      ok = document.execCommand('copy');
    } catch {
      ok = false;
    }
    ta.remove();
    return ok;
  }
}
