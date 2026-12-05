import { existsSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig, devices } from '@playwright/test';

// Ports come from the root .env.worktree when it exists (docs/execution/README.md).
const worktreeEnv = fileURLToPath(new URL('../.env.worktree', import.meta.url));
if (existsSync(worktreeEnv)) process.loadEnvFile(worktreeEnv);

const webUrl = process.env.E2E_WEB_URL || 'http://localhost:5174';
const apiUrl = process.env.E2E_API_URL || 'http://localhost:5100';

export default defineConfig({
  testDir: './tests',
  globalSetup: '../backend/src/test/migrateTestDatabase.cjs',
  forbidOnly: Boolean(process.env.CI),
  // One browser: the development laptop has 8 GB of memory (AUTH-DEC-001, change of 2026-12-05).
  workers: 1,
  expect: { timeout: 10_000 },
  reporter: [['list'], ['html', { open: 'never' }]],
  use: { baseURL: webUrl, trace: 'retain-on-failure' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: [
    {
      command: 'node src/server.js',
      cwd: '../backend',
      url: `${apiUrl}/api/health`,
      // NODE_ENV=test makes the API use DB_NAME_TEST, which must end with _test
      // Emails are only written to the folder where the tests read them (backend/src/test/setupEnv.js).
      env: {
        NODE_ENV: 'test',
        PORT: new URL(apiUrl).port,
        CORS_ORIGINS: webUrl,
        MAIL_DRIVER: 'file',
        APP_URL: webUrl,
        MAIL_DIR: path.join(os.tmpdir(), 'construction-test-mail'),
        // Not the photos of development (backend/.env).
        UPLOAD_DIR: path.join(os.tmpdir(), 'construction-e2e-uploads'),
      },
    },
    {
      command: 'npm run dev',
      cwd: '../frontend',
      url: webUrl,
      env: { WEB_PORT: new URL(webUrl).port, API_PROXY_TARGET: apiUrl },
    },
  ],
});
