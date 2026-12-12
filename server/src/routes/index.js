import { Router } from 'express';
import { listCategories, listQuestions } from '../controllers/questionsController.js';
import { makeQuizzesController } from '../controllers/quizzesController.js';

export function apiRouter(config, limiters) {
  const router = Router();
  const quizzes = makeQuizzesController(config);

  router.get('/questions', listQuestions);
  router.get('/questions/categories', listCategories);

  router.post('/quizzes', limiters.createQuiz, quizzes.create);
  router.get('/quizzes/:slug', quizzes.show);
  router.delete('/quizzes/:slug', quizzes.destroy);
  router.get('/quizzes/:slug/manage', quizzes.manage);
  router.get('/quizzes/:slug/leaderboard', quizzes.leaderboard);
  router.post('/quizzes/:slug/attempts', limiters.attempts, quizzes.submitAttempt);
  router.get('/quizzes/:slug/attempts/:attemptId', quizzes.showAttempt);

  return router;
}
