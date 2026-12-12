// One-time / on-demand seed: `npm run seed`. Not run on server boot.
import { connectDatabase, disconnectDatabase } from '../src/db.js';
import { seedQuestions } from './seed-lib.js';

const uri = process.env.MONGODB_URI;
if (!uri) {
  console.error('MONGODB_URI is not set. Add it to server/.env first.');
  process.exit(1);
}

try {
  await connectDatabase(uri);
  const summary = await seedQuestions();
  console.log(`Seed complete: ${summary.total} questions (${summary.inserted} inserted, ${summary.updated} updated, ${summary.deactivated} deactivated).`);
} catch (err) {
  console.error(err.message);
  process.exitCode = 1;
} finally {
  await disconnectDatabase();
}
