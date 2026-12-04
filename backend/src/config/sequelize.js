import { Sequelize } from 'sequelize';
import { logger } from '../utils/logger.js';
import databaseConfig from './database.cjs';
import { env } from './env.js';

export const sequelize = new Sequelize({
  ...databaseConfig[env.NODE_ENV],
  logging: (sql) => logger.debug(sql),
});

const MIN_MYSQL = [8, 0, 16]; // first version that enforces CHECK constraints

export function isSupportedMysql(version) {
  if (/mariadb/i.test(version)) return false;
  const parts = version.split(/[.-]/).slice(0, 3).map(Number);
  for (let i = 0; i < MIN_MYSQL.length; i += 1) {
    if (parts[i] !== MIN_MYSQL[i]) return parts[i] > MIN_MYSQL[i];
  }
  return true;
}

export async function connectDatabase() {
  await sequelize.authenticate();
  const [[{ version }]] = await sequelize.query('SELECT VERSION() AS version');
  if (!isSupportedMysql(version)) {
    throw new Error(`MySQL ${MIN_MYSQL.join('.')} or newer is required (found ${version})`);
  }
  return version;
}
