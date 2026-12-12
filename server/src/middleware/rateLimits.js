import { rateLimit } from 'express-rate-limit';

const handler = (req, res, next, options) =>
  res.status(options.statusCode).json({
    error: { code: 'RATE_LIMITED', message: 'Too many requests. Please wait a moment and try again.' },
  });

export function makeRateLimiters({ rateLimits }) {
  const make = (windowMs, limit) =>
    rateLimit({ windowMs, limit, standardHeaders: 'draft-8', legacyHeaders: false, handler });
  return {
    general: make(15 * 60 * 1000, rateLimits.generalPer15Min),
    createQuiz: make(60 * 60 * 1000, rateLimits.createPerHour),
    attempts: make(10 * 60 * 1000, rateLimits.attemptsPer10Min),
  };
}
