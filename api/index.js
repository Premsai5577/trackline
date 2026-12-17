import { connectDatabase } from '../server/src/config/db.js';
import { createApp } from '../server/src/app.js';

const app = createApp();

export default async function handler(req, res) {
  if (req.url !== '/api/health' && !req.url.startsWith('/api/health?')) {
    if (!process.env.MONGODB_URI && process.env.USE_IN_MEMORY_DB !== 'true') {
      return res.status(503).json({
        success: false,
        message:
          'Database is not configured. Please set the MONGODB_URI environment variable in your deployment settings.',
      });
    }
    try {
      await connectDatabase();
    } catch (err) {
      return res.status(503).json({
        success: false,
        message: `Database connection failed: ${err.message}`,
      });
    }
  } else if (process.env.MONGODB_URI) {
    try {
      await connectDatabase();
    } catch {
      // Allow /api/health to report disconnected status cleanly
    }
  }

  return app(req, res);
}
