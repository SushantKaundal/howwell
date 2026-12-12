import { getCategories, getRandomQuestions } from '../services/questionService.js';

export async function listQuestions(req, res) {
  const exclude = typeof req.query.exclude === 'string' ? req.query.exclude.split(',').filter(Boolean) : undefined;
  const questions = await getRandomQuestions({ category: req.query.category, limit: req.query.limit, exclude });
  res.set('Cache-Control', 'no-store').json({ questions });
}

export async function listCategories(req, res) {
  res.set('Cache-Control', 'public, max-age=300').json({ categories: await getCategories() });
}
