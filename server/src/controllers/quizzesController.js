import { createQuiz, deleteQuiz, findQuizBySlug, getManageView, toPublicQuiz } from '../services/quizService.js';
import { getAttempt, getLeaderboard, submitAttempt } from '../services/attemptService.js';

export const makeQuizzesController = (config) => ({
  async create(req, res) {
    res.status(201).json(await createQuiz(req.body, { publicBaseUrl: config.publicBaseUrl }));
  },
  async show(req, res) {
    res.json(toPublicQuiz(await findQuizBySlug(req.params.slug)));
  },
  async submitAttempt(req, res) {
    const { result, created } = await submitAttempt(req.params.slug, req.body);
    res.status(created ? 201 : 200).json(result);
  },
  async showAttempt(req, res) {
    res.json(await getAttempt(req.params.slug, req.params.attemptId));
  },
  async leaderboard(req, res) {
    res.set('Cache-Control', 'no-store').json(await getLeaderboard(req.params.slug, req.query));
  },
  async manage(req, res) {
    res.set('Cache-Control', 'no-store').json(
      await getManageView(req.params.slug, req.get('authorization'), { publicBaseUrl: config.publicBaseUrl }),
    );
  },
  async destroy(req, res) {
    await deleteQuiz(req.params.slug, req.get('authorization'));
    res.status(204).end();
  },
});
