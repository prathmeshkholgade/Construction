import { Transaction } from 'sequelize';
import { sequelize } from '../config/sequelize.js';

const MAX_ATTEMPTS = 3;

/**
 * Runs work(transaction) at READ COMMITTED, and again from the start after a deadlock
 * (docs/modules/auth/db.md, "How the rules work"). Send emails only after it resolves.
 */
export async function inTransaction(work) {
  for (let attempt = 1; ; attempt += 1) {
    try {
      return await sequelize.transaction(
        { isolationLevel: Transaction.ISOLATION_LEVELS.READ_COMMITTED },
        work,
      );
    } catch (error) {
      if (error.parent?.code !== 'ER_LOCK_DEADLOCK' || attempt === MAX_ATTEMPTS) throw error;
    }
  }
}
