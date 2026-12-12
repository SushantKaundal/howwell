import mongoose from 'mongoose';

export const health = (req, res) => res.json({ status: 'ok' });

/** Readiness: verifies the database connection. */
export async function ready(req, res) {
  try {
    if (mongoose.connection.readyState !== 1) throw new Error('not connected');
    await mongoose.connection.db.admin().ping();
    res.json({ status: 'ready' });
  } catch {
    res.status(503).json({ error: { code: 'NOT_READY', message: 'Database unavailable.' } });
  }
}
