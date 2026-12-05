import os from 'node:os';
import path from 'node:path';
import '../config/loadEnv.cjs';

// Fixed, fake values so tests never depend on (or use) the secrets in backend/.env.
Object.assign(process.env, {
  NODE_ENV: 'test',
  JWT_ACCESS_SECRET: 'test-access-secret-test-access-secret',
  JWT_ACCESS_EXPIRES_IN: '15m',
  VERIFICATION_CODE_SECRET: 'test-code-secret-test-code-secret-test',
  MAIL_DRIVER: 'file',
  MAIL_DIR: path.join(os.tmpdir(), 'construction-test-mail'),
  BCRYPT_ROUNDS: '4',
  CORS_ORIGINS: 'http://localhost:5173',
  APP_URL: 'http://localhost:5173',
  // One folder per Jest worker: test files run at the same time, and some empty the folder.
  UPLOAD_DIR: path.join(
    os.tmpdir(),
    `construction-test-uploads-${process.env.JEST_WORKER_ID ?? 0}`,
  ),
});
