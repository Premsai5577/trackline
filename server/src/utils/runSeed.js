import { connectDatabase, disconnectDatabase } from '../config/db.js';
import { DEMO_CREDENTIALS, ensureDemoWorkspace } from './seedDemoData.js';

async function run() {
  const { mode } = await connectDatabase();
  const result = await ensureDemoWorkspace();
  // eslint-disable-next-line no-console
  console.log(
    `[Trackline Seed] Connected (${mode}). Demo user: ${DEMO_CREDENTIALS.email} (${result.count} applications, newly seeded: ${result.seeded}).`
  );
  await disconnectDatabase();
}

run().catch((err) => {
  // eslint-disable-next-line no-console
  console.error('[Trackline Seed] Failed:', err.message);
  process.exit(1);
});
