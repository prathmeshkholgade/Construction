import { createApp } from './app.js';
import { env } from './config/env.js';
import { connectDatabase, sequelize } from './config/sequelize.js';
import { logger } from './utils/logger.js';

async function start() {
  const version = await connectDatabase();
  logger.info(`Connected to MySQL ${version}`);

  const server = createApp().listen(env.PORT, (error) => {
    if (error) {
      logger.fatal({ err: error }, 'Could not start the server');
      process.exit(1);
    }
    logger.info(`API listening on http://localhost:${env.PORT}`);
  });

  const shutdown = (signal) => {
    logger.info(`${signal} received, shutting down`);
    setTimeout(() => process.exit(1), 10_000).unref();
    server.close(async () => {
      await sequelize.close();
      process.exit(0);
    });
  };
  process.once('SIGINT', shutdown);
  process.once('SIGTERM', shutdown);
}

start().catch((error) => {
  logger.fatal({ err: error }, 'Startup failed');
  process.exitCode = 1;
});
