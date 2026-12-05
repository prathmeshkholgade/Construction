import { Op } from 'sequelize';
import { PasswordReset, User } from '../../models/index.js';

/**
 * Changes the address only while the user is still unverified and active (db.md, rule 9, step 5).
 * False when no row changed.
 */
export async function changeUnverifiedEmail(id, email, transaction) {
  const where = { id, emailVerifiedAt: null, status: 'active' };
  const [changed] = await User.update({ email }, { where, transaction });
  return changed === 1;
}

/** Marks the user's reset links that are still open as used. */
export function closeResetLinks(userId, now, transaction) {
  return PasswordReset.update(
    { usedAt: now },
    { where: { userId, usedAt: null, expiresAt: { [Op.gt]: now } }, transaction },
  );
}
