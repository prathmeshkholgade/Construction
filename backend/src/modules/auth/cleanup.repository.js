import { Op } from 'sequelize';
import { EmailVerificationCode, PasswordReset, Session } from '../../models/index.js';

/**
 * What the cleanup deletes (db.md, "Expiry and cleanup"): rows whose expiry or revocation is
 * before the cutoff. Dates go only through a model `where` (db.md, "Conventions").
 */
const OLD_ROWS = {
  // Its refresh tokens go with it (ON DELETE CASCADE).
  sessions: {
    Model: Session,
    where: (cutoff) => ({
      [Op.or]: [{ expiresAt: { [Op.lt]: cutoff } }, { endedAt: { [Op.lt]: cutoff } }],
    }),
  },
  passwordResets: {
    Model: PasswordReset,
    where: (cutoff) => ({
      [Op.or]: [{ expiresAt: { [Op.lt]: cutoff } }, { usedAt: { [Op.lt]: cutoff } }],
    }),
  },
  verificationCodes: {
    Model: EmailVerificationCode,
    where: (cutoff) => ({ expiresAt: { [Op.lt]: cutoff } }),
  },
};

export const CLEANED_TABLES = Object.keys(OLD_ROWS);

/** The ids of at most `limit` old rows of one table. */
export async function findOldIds(table, cutoff, limit, transaction) {
  const { Model, where } = OLD_ROWS[table];
  const rows = await Model.findAll({
    attributes: ['id'],
    where: where(cutoff),
    order: [['id', 'ASC']],
    limit,
    transaction,
  });
  return rows.map(({ id }) => id);
}

/**
 * Deletes these rows, with the time condition repeated: a row that changed since it was read is
 * kept. Resolves to the number deleted, 0 for rows another run already deleted.
 */
export function deleteOldByIds(table, ids, cutoff, transaction) {
  const { Model, where } = OLD_ROWS[table];
  return Model.destroy({ where: { id: ids, ...where(cutoff) }, transaction });
}
