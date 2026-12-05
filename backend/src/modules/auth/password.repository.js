import { PasswordReset, User } from '../../models/index.js';

/** The newest link of the user, or null. */
export function findNewestReset(userId, transaction) {
  return PasswordReset.findOne({ where: { userId }, order: [['id', 'DESC']], transaction });
}

export function createReset(reset, transaction) {
  return PasswordReset.create(reset, { transaction });
}

export function findResetByTokenHash(tokenHash, transaction) {
  return PasswordReset.findOne({ where: { tokenHash }, transaction });
}

/** Read again with the row locked until the transaction ends. Null if it is gone. */
export function lockReset(id, transaction) {
  return PasswordReset.findByPk(id, { transaction, lock: transaction.LOCK.UPDATE });
}

/** Marks every open link of the user as used. */
export function closeOpenResets(userId, usedAt, transaction) {
  return PasswordReset.update({ usedAt }, { where: { userId, usedAt: null }, transaction });
}

export function setPasswordHash(userId, passwordHash, transaction) {
  return User.update({ passwordHash }, { where: { id: userId }, transaction });
}
