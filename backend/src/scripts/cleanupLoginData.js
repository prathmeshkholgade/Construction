// Daily job: deletes verification codes, reset links and sessions 30 days after they expired or
// were revoked. Run it with `npm run cleanup -w backend`; the host schedules it once a day
// (docs/ARCHITECTURE.md, "Scheduled jobs"). It uses the database of NODE_ENV, like the server.
import { connectDatabase, sequelize } from '../config/sequelize.js';
import { runCleanup } from '../modules/auth/cleanup.service.js';
import { logger } from '../utils/logger.js';

async function main() {
  try {
    await connectDatabase();
  } catch (error) {
    logger.error({ err: error }, 'Deleting expired login data failed: no database');
    return 1;
  }
  try {
    return await runCleanup({ log: logger });
  } finally {
    await sequelize.close();
  }
}

process.exitCode = await main();
