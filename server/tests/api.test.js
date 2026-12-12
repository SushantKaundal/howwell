import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { buildQuizPayload, newKey, setupTestApp } from './helpers.js';
import { Quiz } from '../src/models/Quiz.js';
import { Attempt } from '../src/models/Attempt.js';

let ctx;
beforeAll(async () => {
  ctx = await setupTestApp();
});
afterAll(async () => {
  await ctx?.teardown();
});

const api = () => ctx.api();

/** Creator answers 'b' for every question. */
async function createQuiz(overrides = {}) {
  const payload = await buildQuizPayload({ answerFor: () => 'b', ...overrides });
  const res = await api().post('/api/v1/quizzes').send(payload).expect(201);
  return { ...res.body, payload };
}

async function fetchPublicQuiz(slug) {
  return (await api().get(`/api/v1/quizzes/${slug}`).expect(200)).body;
}

function answersWithCorrect(quiz, correctCount) {
  return quiz.questions.map((q, i) => ({ questionId: q.id, optionId: i < correctCount ? 'b' : 'c' }));
}

function submit(slug, body) {
  return api().post(`/api/v1/quizzes/${slug}/attempts`).send({ nickname: 'Ravi', idempotencyKey: newKey(), ...body });
}

describe('health', () => {
  it('GET /healthz returns ok', async () => {
    const res = await api().get('/healthz').expect(200);
    expect(res.body).toEqual({ status: 'ok' });
  });
  it('GET /readyz checks the database', async () => {
    await api().get('/readyz').expect(200);
  });
  it('unknown routes use the error shape', async () => {
    const res = await api().get('/api/v1/nope').expect(404);
    expect(res.body.error).toMatchObject({ code: 'NOT_FOUND' });
  });
});

describe('GET /questions', () => {
  it('returns active questions without answer keys', async () => {
    const res = await api().get('/api/v1/questions?limit=15').expect(200);
    expect(res.body.questions).toHaveLength(15);
    for (const q of res.body.questions) {
      expect(q).not.toHaveProperty('correctOptionId');
      expect(q.options).toHaveLength(4);
    }
  });
  it('filters by category and rejects unknown categories', async () => {
    const res = await api().get('/api/v1/questions?category=funny&limit=5').expect(200);
    expect(res.body.questions.every((q) => q.category === 'funny')).toBe(true);
    await api().get('/api/v1/questions?category=secrets').expect(400);
    await api().get('/api/v1/questions?limit=-3').expect(400);
  });
  it('accepts several categories and draws from each evenly', async () => {
    const res = await api().get('/api/v1/questions?category=love,funny,childhood&limit=12').expect(200);
    const qs = res.body.questions;
    expect(qs).toHaveLength(12);
    expect(new Set(qs.map((q) => q.id)).size).toBe(12);
    const counts = qs.reduce((m, q) => ({ ...m, [q.category]: (m[q.category] ?? 0) + 1 }), {});
    expect(counts).toEqual({ love: 4, funny: 4, childhood: 4 });
    // The first 10 are balanced too (round-robin), so a quiz gets a fair mix.
    const firstTen = qs.slice(0, 10).map((q) => q.category);
    for (const c of ['love', 'funny', 'childhood']) expect(firstTen.filter((x) => x === c).length).toBeGreaterThanOrEqual(3);
    await api().get('/api/v1/questions?category=love,secrets').expect(400);
  });

  it('lists categories', async () => {
    const res = await api().get('/api/v1/questions/categories').expect(200);
    expect(res.body.categories).toHaveLength(7);
  });
});

describe('POST /quizzes', () => {
  it('creates a quiz and returns slug, share URL and owner token', async () => {
    const created = await createQuiz();
    expect(created.slug).toMatch(/^[A-Za-z0-9_-]{12}$/);
    expect(created.shareUrl).toBe(`https://knowme.test/q/${created.slug}`);
    expect(created.ownerToken.length).toBeGreaterThanOrEqual(40);
    const stored = await Quiz.findOne({ slug: created.slug }).select('+ownerTokenHash').lean();
    expect(stored.ownerTokenHash).not.toBe(created.ownerToken);
    expect(stored.questions).toHaveLength(10);
  });

  it('accepts custom multiple-choice questions', async () => {
    const payload = await buildQuizPayload();
    payload.questions[9] = {
      text: '  What is my  favourite board game? ',
      options: [{ id: 'x1', text: 'Chess' }, { id: 'x2', text: 'Ludo' }, { id: 'x3', text: 'Carrom' }],
      correctOptionId: 'x2',
    };
    const res = await api().post('/api/v1/quizzes').send(payload).expect(201);
    const stored = await Quiz.findOne({ slug: res.body.slug }).lean();
    const custom = stored.questions[9];
    expect(custom).toMatchObject({ text: 'What is my favourite board game?', correctOptionId: 'b', custom: true });
    expect(custom.options.map((o) => o.id)).toEqual(['a', 'b', 'c']);
  });

  it('snapshots bank text from the database, ignoring client-supplied text', async () => {
    const payload = await buildQuizPayload();
    payload.questions[0].text = '<script>alert(1)</script>';
    const res = await api().post('/api/v1/quizzes').send(payload).expect(201);
    const quiz = await fetchPublicQuiz(res.body.slug);
    expect(quiz.questions[0].text).not.toContain('script');
  });

  it.each([
    ['missing name', (p) => ({ ...p, creatorName: '   ' })],
    ['name too long', (p) => ({ ...p, creatorName: 'x'.repeat(41) })],
    ['9 questions', (p) => ({ ...p, questions: p.questions.slice(0, 9) })],
    ['11 questions', (p) => ({ ...p, questions: [...p.questions, { questionId: 'love-050', correctOptionId: 'a' }] })],
    ['duplicate question id', (p) => ({ ...p, questions: [...p.questions.slice(0, 9), p.questions[0]] })],
    ['unknown question id', (p) => ({ ...p, questions: [...p.questions.slice(0, 9), { questionId: 'love-999', correctOptionId: 'a' }] })],
    ['invalid answer option', (p) => ({ ...p, questions: [...p.questions.slice(0, 9), { ...p.questions[9], correctOptionId: 'z' }] })],
    ['custom with one option', (p) => ({ ...p, questions: [...p.questions.slice(0, 9), { text: 'Hmm?', options: ['Only'], correctOptionId: 'a' }] })],
    ['custom with duplicate options', (p) => ({ ...p, questions: [...p.questions.slice(0, 9), { text: 'Hmm?', options: ['Same', 'same'], correctOptionId: 'a' }] })],
    ['custom without answer', (p) => ({ ...p, questions: [...p.questions.slice(0, 9), { text: 'Hmm?', options: ['A', 'B'] }] })],
    ['questions not an array', (p) => ({ ...p, questions: 'all' })],
  ])('rejects invalid payload: %s', async (_name, mutate) => {
    const payload = mutate(await buildQuizPayload());
    const res = await api().post('/api/v1/quizzes').send(payload).expect(400);
    expect(res.body.error).toHaveProperty('code');
    expect(res.body.error).toHaveProperty('message');
  });

  it('rejects malformed JSON and oversized bodies', async () => {
    await api().post('/api/v1/quizzes').set('Content-Type', 'application/json').send('{bad').expect(400);
    await api().post('/api/v1/quizzes').send({ creatorName: 'x'.repeat(20000) }).expect(413);
  });
});

describe('public quiz responses', () => {
  it('omit answer keys and owner secrets', async () => {
    const { slug, ownerToken } = await createQuiz();
    const res = await api().get(`/api/v1/quizzes/${slug}`).expect(200);
    const body = JSON.stringify(res.body);
    expect(body).not.toContain('correctOptionId');
    expect(body).not.toContain('ownerToken');
    expect(body).not.toContain(ownerToken);
    expect(res.body).toMatchObject({ slug, creatorName: 'Asha', total: 10 });
    expect(res.body.questions).toHaveLength(10);
  });

  it('returns 404 for invalid or unknown slugs', async () => {
    const a = await api().get('/api/v1/quizzes/doesNotExist1').expect(404);
    expect(a.body.error.code).toBe('QUIZ_NOT_FOUND');
    await api().get('/api/v1/quizzes/%24where').expect(404);
    await api().get('/api/v1/quizzes/doesNotExist1/leaderboard').expect(404);
    await submit('doesNotExist1', { answers: [] }).expect(404);
  });
});

describe('POST /quizzes/:slug/attempts', () => {
  it.each([0, 5, 10])('scores %i/10 on the server', async (correct) => {
    const { slug } = await createQuiz();
    const quiz = await fetchPublicQuiz(slug);
    const res = await submit(slug, { answers: answersWithCorrect(quiz, correct) }).expect(201);
    expect(res.body).toMatchObject({ score: correct, total: 10, percentage: correct * 10 });
    expect(res.body.attemptId).toMatch(/^[A-Za-z0-9_-]{16}$/);
    expect(JSON.stringify(res.body)).not.toContain('correctOptionId');
  });

  it('ignores client-sent scores', async () => {
    const { slug } = await createQuiz();
    const quiz = await fetchPublicQuiz(slug);
    const res = await submit(slug, { answers: answersWithCorrect(quiz, 0), score: 10, percentage: 100 }).expect(201);
    expect(res.body.score).toBe(0);
  });

  it('rejects duplicate, missing and invalid answers', async () => {
    const { slug } = await createQuiz();
    const quiz = await fetchPublicQuiz(slug);
    const valid = answersWithCorrect(quiz, 3);
    await submit(slug, { answers: valid.slice(0, 9) }).expect(400);
    await submit(slug, { answers: [...valid.slice(0, 9), valid[0]] }).expect(400);
    await submit(slug, { answers: [...valid.slice(0, 9), { questionId: 'love-001x', optionId: 'a' }] }).expect(400);
    await submit(slug, { answers: [...valid.slice(0, 9), { questionId: valid[9].questionId, optionId: 'e' }] }).expect(400);
    await submit(slug, { answers: valid, nickname: '' }).expect(400);
    await submit(slug, { answers: valid, idempotencyKey: 'short' }).expect(400);
    expect(await Attempt.countDocuments({})).toBeGreaterThanOrEqual(0);
  });

  it('returns the same result when retried with the same idempotency key', async () => {
    const { slug } = await createQuiz();
    const quiz = await fetchPublicQuiz(slug);
    const body = { nickname: 'Retry', answers: answersWithCorrect(quiz, 7), idempotencyKey: newKey() };
    const first = await api().post(`/api/v1/quizzes/${slug}/attempts`).send(body).expect(201);
    const second = await api().post(`/api/v1/quizzes/${slug}/attempts`).send(body).expect(200);
    expect(second.body.attemptId).toBe(first.body.attemptId);
    expect(second.body.score).toBe(7);
    // Concurrent retries also collapse to one attempt.
    const concurrentKey = newKey();
    const results = await Promise.all(
      [1, 2, 3].map(() => api().post(`/api/v1/quizzes/${slug}/attempts`).send({ ...body, idempotencyKey: concurrentKey })),
    );
    expect(new Set(results.map((r) => r.body.attemptId)).size).toBe(1);
    const lb = await api().get(`/api/v1/quizzes/${slug}/leaderboard`).expect(200);
    expect(lb.body.totalAttempts).toBe(2);
  });

  it('allows multiple intentional attempts and fetches a result summary', async () => {
    const { slug } = await createQuiz();
    const quiz = await fetchPublicQuiz(slug);
    const a = await submit(slug, { answers: answersWithCorrect(quiz, 4) }).expect(201);
    const b = await submit(slug, { answers: answersWithCorrect(quiz, 9) }).expect(201);
    expect(a.body.attemptId).not.toBe(b.body.attemptId);
    const res = await api().get(`/api/v1/quizzes/${slug}/attempts/${a.body.attemptId}`).expect(200);
    expect(res.body).toMatchObject({ score: 4, total: 10, percentage: 40, rank: 2, feedback: 'You know me pretty well!', creatorName: 'Asha' });
    expect(JSON.stringify(res.body)).not.toContain('correctOptionId');
    await api().get(`/api/v1/quizzes/${slug}/attempts/unknownAttempt1`).expect(404);
    // An attempt id cannot be read through a different quiz.
    const other = await createQuiz();
    await api().get(`/api/v1/quizzes/${other.slug}/attempts/${a.body.attemptId}`).expect(404);
  });
});

describe('leaderboard', () => {
  it('orders by score desc, then submission time asc, and paginates', async () => {
    const { slug } = await createQuiz();
    const quiz = await fetchPublicQuiz(slug);
    const empty = await api().get(`/api/v1/quizzes/${slug}/leaderboard`).expect(200);
    expect(empty.body).toMatchObject({ entries: [], totalAttempts: 0, hasMore: false });

    const plays = [['Early5', 5], ['Top9', 9], ['Late5', 5], ['Low1', 1], ['Mid7', 7]];
    for (const [nickname, correct] of plays) {
      await submit(slug, { nickname, answers: answersWithCorrect(quiz, correct) }).expect(201);
      await new Promise((r) => setTimeout(r, 5));
    }
    const res = await api().get(`/api/v1/quizzes/${slug}/leaderboard`).expect(200);
    expect(res.body.entries.map((e) => e.nickname)).toEqual(['Top9', 'Mid7', 'Early5', 'Late5', 'Low1']);
    expect(res.body.entries.map((e) => e.rank)).toEqual([1, 2, 3, 4, 5]);
    expect(Object.keys(res.body.entries[0]).sort()).toEqual(['nickname', 'rank', 'score', 'total']);

    const page = await api().get(`/api/v1/quizzes/${slug}/leaderboard?limit=2&offset=2`).expect(200);
    expect(page.body.entries.map((e) => [e.rank, e.nickname])).toEqual([[3, 'Early5'], [4, 'Late5']]);
    expect(page.body.hasMore).toBe(true);
  });

  it('breaks exact timestamp ties by id for a stable order', async () => {
    const { slug } = await createQuiz();
    const quiz = await Quiz.findOne({ slug }).lean();
    const at = new Date('2026-01-01T00:00:00Z');
    await Attempt.insertMany(
      ['T1', 'T2', 'T3'].map((nickname, i) => ({ quizId: quiz._id, attemptPublicId: `tieAttempt000${i}`, nickname, score: 6, total: 10, submittedAt: at, idempotencyKey: `tie-key-${i}-abc` })),
    );
    const first = await api().get(`/api/v1/quizzes/${slug}/leaderboard`).expect(200);
    const second = await api().get(`/api/v1/quizzes/${slug}/leaderboard`).expect(200);
    expect(first.body.entries.map((e) => e.nickname)).toEqual(['T1', 'T2', 'T3']);
    expect(second.body.entries).toEqual(first.body.entries);
  });

  it('returns at most 20 entries by default', async () => {
    const { slug } = await createQuiz();
    const quiz = await Quiz.findOne({ slug }).lean();
    await Attempt.insertMany(
      Array.from({ length: 25 }, (_, i) => ({ quizId: quiz._id, attemptPublicId: `bulkAttempt${String(i).padStart(4, '0')}`, nickname: `P${i}`, score: i % 11, total: 10, submittedAt: new Date(), idempotencyKey: `bulk-key-${i}-abc` })),
    );
    const res = await api().get(`/api/v1/quizzes/${slug}/leaderboard`).expect(200);
    expect(res.body.entries).toHaveLength(20);
    expect(res.body.hasMore).toBe(true);
    expect(res.body.totalAttempts).toBe(25);
  });
});

describe('creator management', () => {
  it('requires the owner token', async () => {
    const { slug, ownerToken } = await createQuiz();
    const quiz = await fetchPublicQuiz(slug);
    await submit(slug, { nickname: 'Friend', answers: answersWithCorrect(quiz, 6) }).expect(201);

    const none = await api().get(`/api/v1/quizzes/${slug}/manage`).expect(401);
    expect(none.body.error.code).toBe('UNAUTHORIZED');
    await api().get(`/api/v1/quizzes/${slug}/manage`).set('Authorization', 'Bearer wrong-token-wrong-token-wrong').expect(403);
    await api().get(`/api/v1/quizzes/${slug}/manage?token=${ownerToken}`).expect(401);

    const other = await createQuiz();
    await api().get(`/api/v1/quizzes/${slug}/manage`).set('Authorization', `Bearer ${other.ownerToken}`).expect(403);

    const res = await api().get(`/api/v1/quizzes/${slug}/manage`).set('Authorization', `Bearer ${ownerToken}`).expect(200);
    expect(res.body.stats).toEqual({ totalAttempts: 1, averageScore: 6 });
    expect(res.body.attempts[0]).toMatchObject({ nickname: 'Friend', score: 6, total: 10 });
    expect(res.body.questions[0].correctOptionId).toBe('b');
    expect(JSON.stringify(res.body)).not.toContain('ownerTokenHash');
  });

  it('rejects unauthorized deletion and deletes quiz + attempts for the owner', async () => {
    const { slug, ownerToken } = await createQuiz();
    const quiz = await fetchPublicQuiz(slug);
    const attempt = await submit(slug, { answers: answersWithCorrect(quiz, 2) }).expect(201);
    const quizDoc = await Quiz.findOne({ slug }).lean();

    await api().delete(`/api/v1/quizzes/${slug}`).expect(401);
    await api().delete(`/api/v1/quizzes/${slug}`).set('Authorization', 'Bearer not-the-right-token-at-all').expect(403);
    await api().get(`/api/v1/quizzes/${slug}`).expect(200);

    await api().delete(`/api/v1/quizzes/${slug}`).set('Authorization', `Bearer ${ownerToken}`).expect(204);
    expect(await Attempt.countDocuments({ quizId: quizDoc._id })).toBe(0);

    // Deleted quiz is inaccessible everywhere.
    await api().get(`/api/v1/quizzes/${slug}`).expect(404);
    await api().get(`/api/v1/quizzes/${slug}/leaderboard`).expect(404);
    await api().get(`/api/v1/quizzes/${slug}/attempts/${attempt.body.attemptId}`).expect(404);
    await submit(slug, { answers: answersWithCorrect(quiz, 2) }).expect(404);
    await api().get(`/api/v1/quizzes/${slug}/manage`).set('Authorization', `Bearer ${ownerToken}`).expect(404);
    await api().delete(`/api/v1/quizzes/${slug}`).set('Authorization', `Bearer ${ownerToken}`).expect(404);
  });
});

describe('security middleware', () => {
  it('sets Helmet headers and enforces strict CORS', async () => {
    const ok = await api().get('/healthz').set('Origin', 'http://localhost:5173').expect(200);
    expect(ok.headers['access-control-allow-origin']).toBe('http://localhost:5173');
    expect(ok.headers['x-content-type-options']).toBe('nosniff');
    expect(ok.headers['x-powered-by']).toBeUndefined();
    const bad = await api().get('/api/v1/questions').set('Origin', 'https://evil.example').expect(403);
    expect(bad.body.error.code).toBe('CORS_NOT_ALLOWED');
  });
});
