import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';

/** URL-safe random string with `bytes` bytes of entropy. */
export const randomId = (bytes) => randomBytes(bytes).toString('base64url');

export const generateSlug = () => randomId(9); // 12 chars, 72 bits
export const generateOwnerToken = () => randomId(32); // 43 chars, 256 bits
export const generateAttemptId = () => randomId(12); // 16 chars, 96 bits

/** Owner tokens are high-entropy random values, so a fast SHA-256 hash is sufficient. */
export const hashToken = (token) => createHash('sha256').update(token, 'utf8').digest('hex');

export function tokenMatchesHash(token, expectedHash) {
  if (typeof token !== 'string' || typeof expectedHash !== 'string') return false;
  const a = Buffer.from(hashToken(token), 'hex');
  const b = Buffer.from(expectedHash, 'hex');
  return a.length === b.length && timingSafeEqual(a, b);
}
