import { Op } from 'sequelize';
import {
  EmailVerificationCode,
  Organization,
  OrganizationMember,
  Permission,
  RefreshToken,
  Role,
  Session,
  User,
} from '../../models/index.js';

/** Without the password hash. */
export function findUserById(id, transaction) {
  return User.findByPk(id, { attributes: { exclude: ['passwordHash'] }, transaction });
}

export function findUserByEmail(email) {
  return User.findOne({ where: { email } });
}

export function lockUser(id, transaction) {
  return User.findByPk(id, { transaction, lock: transaction.LOCK.UPDATE });
}

export function lockUserByEmail(email, transaction) {
  return User.findOne({ where: { email }, transaction, lock: transaction.LOCK.UPDATE });
}

export function createUser(user, transaction) {
  return User.create(user, { transaction });
}

/** False when the account was verified or blocked, so nothing was deleted. */
export async function deleteUnverifiedUser(id, transaction) {
  const where = { id, emailVerifiedAt: null, status: 'active' };
  return (await User.destroy({ where, transaction })) === 1;
}

/** The newest codes of a user or an address, newest first. where: { userId } or { email }. */
export function findNewestCodes(where, { since, limit }, transaction) {
  return EmailVerificationCode.findAll({
    where: { ...where, createdAt: { [Op.gt]: since } },
    order: [['id', 'DESC']],
    limit,
    transaction,
  });
}

export function createCode(code, transaction) {
  return EmailVerificationCode.create(code, { transaction });
}

/** The newest code of the user, locked until the transaction ends. */
export function lockNewestCode(userId, transaction) {
  return EmailVerificationCode.findOne({
    where: { userId },
    order: [['id', 'DESC']],
    transaction,
    lock: transaction.LOCK.UPDATE,
  });
}

export function countMemberships(userId, transaction) {
  return OrganizationMember.count({ where: { userId }, transaction });
}

/** The membership used last, in an organization that is not suspended. Null if there is none. */
export function findLastUsedMembership(userId, transaction) {
  return OrganizationMember.findOne({
    where: { userId },
    include: {
      model: Organization,
      as: 'organization',
      where: { status: 'active' },
      attributes: [],
    },
    // MySQL sorts null last here: an organization that was never opened.
    order: [
      ['lastUsedAt', 'DESC'],
      ['id', 'DESC'],
    ],
    transaction,
  });
}

/** With its organization, role and the names of the role's permissions. */
export function findMembershipDetails(where, transaction) {
  return OrganizationMember.findOne({
    where,
    include: [
      { model: Organization, as: 'organization' },
      {
        model: Role,
        as: 'role',
        include: { model: Permission, as: 'permissions', through: { attributes: [] } },
      },
    ],
    transaction,
  });
}

export function markMembershipUsed(membership, lastUsedAt, transaction) {
  return membership.update({ lastUsedAt }, { transaction });
}

export async function createSession({ tokenHash, ...session }, transaction) {
  const { id } = await Session.create(session, { transaction });
  await RefreshToken.create({ sessionId: id, tokenHash }, { transaction });
}

/** The token with its session. Both rows stay locked until the transaction ends. */
export function lockRefreshToken(tokenHash, transaction) {
  return RefreshToken.findOne({
    where: { tokenHash },
    include: { model: Session, as: 'session', required: true },
    transaction,
    lock: transaction.LOCK.UPDATE,
  });
}

export async function replaceRefreshToken(current, tokenHash, replacedAt, transaction) {
  await current.update({ replacedAt }, { transaction });
  await RefreshToken.create({ sessionId: current.sessionId, tokenHash }, { transaction });
}

export function endSessionsOfUser(userId, endedAt, transaction) {
  return Session.update({ endedAt }, { where: { userId, endedAt: null }, transaction });
}

export async function endSessionByTokenHash(tokenHash, endedAt) {
  const token = await RefreshToken.findOne({ where: { tokenHash } });
  if (token) await Session.update({ endedAt }, { where: { id: token.sessionId, endedAt: null } });
}
