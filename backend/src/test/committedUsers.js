import { randomUUID } from 'node:crypto';
import { Op } from 'sequelize';
import {
  EmailVerificationCode,
  Organization,
  OrganizationMember,
  Project,
  User,
} from '../models/index.js';
import { inTransaction } from '../utils/inTransaction.js';
import { deleteMails } from './mail.js';

/**
 * For tests of services that use their own transactions, so their rows must be committed.
 * Every test file gets its own email domain, because the files run at the same time.
 */
export function createCommittedUsers() {
  const domain = `${randomUUID()}.test`;
  return {
    email: (name = randomUUID()) => `${name}@${domain}`,
    /** Deletes the users of this file with everything that belongs to them. */
    async cleanUp() {
      // READ COMMITTED takes no gap locks, so this does not block or deadlock the inserts of
      // test files that run at the same time; inTransaction retries after a deadlock.
      await inTransaction(async (transaction) => {
        const ofThisFile = { email: { [Op.like]: `%@${domain}` } };
        const users = await User.findAll({ where: ofThisFile, transaction });
        const ownerId = users.map(({ id }) => id);
        const organizations = await Organization.findAll({ where: { ownerId }, transaction });
        const organizationId = organizations.map(({ id }) => id);
        await Project.destroy({ where: { organizationId }, transaction });
        await OrganizationMember.destroy({
          where: { [Op.or]: [{ organizationId }, { userId: ownerId }] },
          transaction,
        });
        await Organization.destroy({ where: { id: organizationId }, transaction });
        await User.destroy({ where: { id: ownerId }, transaction });
        // Codes outlive a replaced account.
        await EmailVerificationCode.destroy({ where: ofThisFile, transaction });
      });
      await deleteMails(domain);
    },
  };
}
