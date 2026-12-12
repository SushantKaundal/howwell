import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { buildQuizPayload, setupTestApp } from './helpers.js';

let ctx;
beforeAll(async () => {
  ctx = await setupTestApp({ RATE_LIMIT_CREATE_PER_HOUR: '2' });
});
afterAll(async () => ctx?.teardown());

describe('rate limits', () => {
  it('limits quiz creation with a 429 in the standard error shape', async () => {
    const payload = await buildQuizPayload();
    await ctx.api().post('/api/v1/quizzes').send(payload).expect(201);
    await ctx.api().post('/api/v1/quizzes').send(payload).expect(201);
    const res = await ctx.api().post('/api/v1/quizzes').send(payload).expect(429);
    expect(res.body.error.code).toBe('RATE_LIMITED');
  });
});
