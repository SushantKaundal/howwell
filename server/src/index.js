import { loadConfig } from './config/index.js';
import { createApp } from './app.js';
import { connectDatabase, disconnectDatabase } from './db.js';
import './models/Question.js';
import './models/Quiz.js';
import './models/Attempt.js';

const config = loadConfig();

async function resolveMongoUri() {
  if (config.mongoUri) return { uri: config.mongoUri, memory: null };
  if (config.isProduction) {
    console.error('MONGODB_URI is required in production.');
    process.exit(1);
  }
  // Development convenience: ephemeral in-memory MongoDB, seeded on start.
  const { MongoMemoryServer } = await import('mongodb-memory-server');
  const memory = await MongoMemoryServer.create();
  console.warn('[dev] MONGODB_URI not set: using an in-memory database (data is lost on restart).');
  return { uri: memory.getUri('knowme'), memory };
}

async function main() {
  const { uri, memory } = await resolveMongoUri();
  await connectDatabase(uri);
  if (memory) {
    const { seedQuestions } = await import('../scripts/seed-lib.js');
    const summary = await seedQuestions();
    console.log(`[dev] Seeded ${summary.total} questions into the in-memory database.`);
  }
  const server = createApp(config).listen(config.port, () => {
    console.log(`API listening on http://localhost:${config.port} (${config.nodeEnv})`);
  });

  const shutdown = async (signal) => {
    console.log(`${signal} received, shutting down.`);
    server.close();
    await disconnectDatabase();
    if (memory) await memory.stop();
    process.exit(0);
  };
  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

main().catch((err) => {
  console.error('Failed to start server:', err?.message || err);
  process.exit(1);
});
