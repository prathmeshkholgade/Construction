import { sequelize } from '../../models/index.js';

export async function pingDatabase() {
  await sequelize.query('SELECT 1');
}
