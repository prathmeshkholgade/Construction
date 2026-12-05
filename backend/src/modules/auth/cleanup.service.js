import { inTransaction } from '../../utils/inTransaction.js';
import * as cleanupRepository from './cleanup.repository.js';

const KEEP_DAYS = 30;
const DAY_MS = 24 * 60 * 60 * 1000;
const BATCH_SIZE = 500;

/**
 * Deletes verification codes, reset links and sessions that expired or were revoked more than 30
 * days before `now` (db.md, "Expiry and cleanup"). An item exactly 30 days old is kept. Each batch
 * is its own READ COMMITTED transaction, so logins are not held up and a second run at the same
 * time only finds fewer rows. Resolves to the number of rows deleted per table.
 */
export async function deleteExpiredLoginData({ now = new Date(), batchSize = BATCH_SIZE } = {}) {
  const cutoff = new Date(now.getTime() - KEEP_DAYS * DAY_MS);
  const deleted = {};
  for (const table of cleanupRepository.CLEANED_TABLES) {
    deleted[table] = 0;
    for (;;) {
      const batch = await inTransaction(async (transaction) => {
        const ids = await cleanupRepository.findOldIds(table, cutoff, batchSize, transaction);
        if (ids.length === 0) return { found: 0, count: 0 };
        const count = await cleanupRepository.deleteOldByIds(table, ids, cutoff, transaction);
        return { found: ids.length, count };
      });
      deleted[table] += batch.count;
      if (batch.found < batchSize) break;
    }
  }
  return deleted;
}

/**
 * The daily job: logs only the numbers of deleted rows, and resolves to the exit code of the
 * script (1 when it failed).
 */
export async function runCleanup({ log, now, cleanup = deleteExpiredLoginData } = {}) {
  try {
    const deleted = await cleanup({ now });
    log.info({ deleted }, 'Expired login data deleted');
    return 0;
  } catch (error) {
    log.error({ err: error }, 'Deleting expired login data failed');
    return 1;
  }
}
