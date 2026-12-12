// Strip control characters and collapse whitespace. Text is always rendered
// as plain text by the client (never as HTML), so no HTML escaping is stored.
// eslint-disable-next-line no-control-regex
const CONTROL = /[\u0000-\u001F\u007F-\u009F\u200B-\u200F\u2028-\u202E\u2060-\u206F\uFEFF]/g;

export function cleanText(value) {
  if (typeof value !== 'string') return '';
  return value.normalize('NFC').replace(CONTROL, ' ').replace(/\s+/g, ' ').trim();
}

export const sameText = (a, b) => cleanText(a).toLowerCase() === cleanText(b).toLowerCase();
