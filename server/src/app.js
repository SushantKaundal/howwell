import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import { loadConfig } from './config/index.js';
import { health, ready } from './controllers/healthController.js';
import { apiRouter } from './routes/index.js';
import { makeRateLimiters } from './middleware/rateLimits.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';

export function createApp(config = loadConfig()) {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', config.trustProxy);
  app.set('query parser', 'simple');

  app.use(helmet());
  app.use(
    cors({
      origin(origin, cb) {
        // Allow non-browser clients (no Origin header) and configured origins only.
        if (!origin || config.clientOrigins.includes(origin)) return cb(null, true);
        return cb(new Error('CORS_NOT_ALLOWED'));
      },
      methods: ['GET', 'POST', 'DELETE'],
      allowedHeaders: ['Content-Type', 'Authorization'],
      maxAge: 600,
    }),
  );

  app.get('/healthz', health);
  app.get('/readyz', ready);

  const limiters = makeRateLimiters(config);
  app.use('/api/v1', limiters.general, express.json({ limit: '16kb', strict: true }), apiRouter(config, limiters));

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
