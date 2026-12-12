import { API_BASE_URL } from '../config/env.js';

export class ApiError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
  get isNetwork() {
    return this.status === 0;
  }
  get isNotFound() {
    return this.status === 404;
  }
}

async function request(path, { method = 'GET', body, token, signal, timeoutMs = 15000 } = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  if (signal) signal.addEventListener('abort', () => controller.abort(), { once: true });
  const headers = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;

  let res;
  try {
    res = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: controller.signal,
      credentials: 'omit',
    });
  } catch (err) {
    if (signal?.aborted) throw err;
    throw new ApiError(0, 'NETWORK_ERROR', 'We couldn’t reach the server. Check your connection and try again.');
  } finally {
    clearTimeout(timer);
  }

  if (res.status === 204) return null;
  let data = null;
  try {
    data = await res.json();
  } catch {
    /* non-JSON response */
  }
  if (!res.ok) {
    const fallback = res.status >= 500 ? 'Something went wrong on our side. Please try again.' : 'Request failed.';
    throw new ApiError(res.status, data?.error?.code || 'HTTP_ERROR', data?.error?.message || fallback);
  }
  return data;
}

const enc = encodeURIComponent;

export const api = {
  getQuestions: ({ category, limit = 30, exclude = [] } = {}, opts) => {
    const params = new URLSearchParams({ limit: String(limit) });
    if (Array.isArray(category) ? category.length : category) params.set('category', [].concat(category).join(','));
    if (exclude.length) params.set('exclude', exclude.join(','));
    return request(`/questions?${params}`, opts);
  },
  getCategories: (opts) => request('/questions/categories', opts),
  createQuiz: (payload) => request('/quizzes', { method: 'POST', body: payload }),
  getQuiz: (slug, opts) => request(`/quizzes/${enc(slug)}`, opts),
  submitAttempt: (slug, payload) => request(`/quizzes/${enc(slug)}/attempts`, { method: 'POST', body: payload }),
  getAttempt: (slug, attemptId, opts) => request(`/quizzes/${enc(slug)}/attempts/${enc(attemptId)}`, opts),
  getLeaderboard: (slug, { offset = 0, limit = 20 } = {}, opts) =>
    request(`/quizzes/${enc(slug)}/leaderboard?offset=${offset}&limit=${limit}`, opts),
  getManage: (slug, token, opts) => request(`/quizzes/${enc(slug)}/manage`, { ...opts, token }),
  deleteQuiz: (slug, token) => request(`/quizzes/${enc(slug)}`, { method: 'DELETE', token }),
};
