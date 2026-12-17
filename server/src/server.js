import { env } from './config/env.js';
import { connectDatabase, disconnectDatabase } from './config/db.js';
import { createApp } from './app.js';
import { ensureDemoWorkspace } from './utils/seedDemoData.js';

async function startServer() {
  const { mode } = await connectDatabase();
  if (mode === 'memory') {
    await ensureDemoWorkspace();
  }

  const app = createApp();
  const server = app.listen(env.port, () => {
    // eslint-disable-next-line no-console
    console.log(
      `[Trackline API] Running on http://localhost:${env.port} (${env.nodeEnv}, db: ${mode})`
    );
  });

  const shutdown = async (signal) => {
    // eslint-disable-next-line no-console
    console.log(`\n[Trackline API] Received ${signal}. Shutting down cleanly...`);
    server.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

startServer().catch((err) => {
  // eslint-disable-next-line no-console
  console.error('[Trackline API] Failed to start:', err.message);
  process.exit(1);
});
