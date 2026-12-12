import mongoose from 'mongoose';

mongoose.set('strictQuery', true);

export async function connectDatabase(uri) {
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000, autoIndex: true });
  // Ensure indexes exist (unique slug, unique idempotency key, leaderboard index).
  await Promise.all(Object.values(mongoose.models).map((m) => m.init()));
  return mongoose.connection;
}

export const disconnectDatabase = () => mongoose.disconnect();
