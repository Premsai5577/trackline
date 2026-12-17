import { Router } from 'express';
import mongoose from 'mongoose';
import authRoutes from './auth.routes.js';
import applicationRoutes from './application.routes.js';

const router = Router();

router.get('/health', (_req, res) => {
  const dbReady = mongoose.connection.readyState === 1;
  res.status(dbReady ? 200 : 503).json({
    success: dbReady,
    service: 'trackline-api',
    database: dbReady ? 'connected' : 'disconnected',
    timestamp: new Date().toISOString(),
  });
});

router.use('/auth', authRoutes);
router.use('/applications', applicationRoutes);

export default router;
