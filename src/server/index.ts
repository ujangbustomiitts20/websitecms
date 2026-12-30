import { createApp } from './app.js';
import { getEnv } from './config/env.js';
import { logger } from './config/logger.js';
import { runMigrations } from './db/migrate.js';
import { seedDatabase } from './db/seed.js';
import { closeDb } from './db/index.js';

const env = getEnv();

// Ensure DB schema is migrated and baseline seed exists on first boot
runMigrations();
seedDatabase();

const app = createApp();
const server = app.listen(env.PORT, () => {
  logger.info(`SitusKampus CMS Server running at ${env.APP_URL} (port ${env.PORT})`);
});

function shutdown(signal: string) {
  logger.info(`Received ${signal}, shutting down gracefully...`);
  server.close(() => {
    closeDb();
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
