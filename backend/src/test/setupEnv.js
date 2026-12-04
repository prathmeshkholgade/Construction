import os from 'node:os';
import path from 'node:path';
import '../config/loadEnv.cjs';

// Fixed, fake values so tests never depend on (or use) the secrets in backend/.env.
Object.assign(process.env, {
  NODE_ENV: 'test',
  JWT_ACCESS_SECRET: 'test-access-secret-test-access-secret',
  JWT_REFRESH_SECRET: 'test-refresh-secret-test-refresh-secret',
  JWT_ACCESS_EXPIRES_IN: '15m',
  JWT_REFRESH_EXPIRES_IN: '7d',
  BCRYPT_ROUNDS: '4',
  CORS_ORIGINS: 'http://localhost:5173',
  UPLOAD_DIR: path.join(os.tmpdir(), 'construction-test-uploads'),
});

// Without a backend/.env (fresh clone, CI) tests that mock the database still run.
process.env.DB_USER ||= 'test';
process.env.DB_NAME ||= 'construction';
process.env.DB_NAME_TEST ||= 'construction_test';
