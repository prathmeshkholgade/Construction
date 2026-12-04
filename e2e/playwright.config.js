import { existsSync } from 'node:fs';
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
  reporter: [['list'], ['html', { open: 'never' }]],
  use: { baseURL: webUrl, trace: 'retain-on-failure' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: [
    {
      command: 'node src/server.js',
      cwd: '../backend',
      url: `${apiUrl}/api/health`,
      // NODE_ENV=test makes the API use DB_NAME_TEST, which must end with _test
      env: { NODE_ENV: 'test', PORT: new URL(apiUrl).port, CORS_ORIGINS: webUrl },
    },
    {
      command: 'npm run dev',
      cwd: '../frontend',
      url: webUrl,
      env: { WEB_PORT: new URL(webUrl).port, API_PROXY_TARGET: apiUrl },
    },
  ],
});
