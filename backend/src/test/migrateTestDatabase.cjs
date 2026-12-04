// Jest globalSetup: brings the _test database up to date once, before any test file runs.
const { execFileSync } = require('node:child_process');
const path = require('node:path');
const { backendRoot } = require('../config/loadEnv.cjs');

const cli = path.join(path.dirname(require.resolve('sequelize-cli/package.json')), 'lib/sequelize');

module.exports = () => {
  if (!process.env.DB_USER || !process.env.DB_NAME || !process.env.DB_NAME_TEST) {
    throw new Error(
      'Backend tests need MySQL: fill DB_* in backend/.env (see backend/env.example)',
    );
  }
  // NODE_ENV=test makes database.cjs refuse any name that does not end with _test.
  const env = { ...process.env, NODE_ENV: 'test' };
  for (const command of ['db:create', 'db:migrate', 'db:seed:all']) {
    try {
      execFileSync(process.execPath, [cli, command], { cwd: backendRoot, env, stdio: 'pipe' });
    } catch (error) {
      throw new Error(`${command} failed on the test database:\n${error.stdout}${error.stderr}`, {
        cause: error,
      });
    }
  }
};
