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
      // READ COMMITTED takes no gap locks, and inTransaction retries after a deadlock. The rows
      // are found with plain reads, which lock nothing, and deleted one by one by primary key:
      // with the few rows the statistics of a test database count, MySQL scans the whole table
      // for `id IN (...)` or a LIKE, locking the fresh rows of test files running at the same
      // time, whose own transactions then deadlock and fail.
      await inTransaction(async (transaction) => {
        const ids = async (Model, where) =>
          (await Model.findAll({ attributes: ['id'], where, transaction })).map(({ id }) => id);
        const deleteEach = async (Model, rowIds) => {
          for (const id of rowIds) await Model.destroy({ where: { id }, transaction });
        };

        const ofThisFile = { email: { [Op.like]: `%@${domain}` } };
        const userId = await ids(User, ofThisFile);
        const organizationId = await ids(Organization, { ownerId: userId });
        await deleteEach(Project, await ids(Project, { organizationId }));
        await deleteEach(
          OrganizationMember,
          await ids(OrganizationMember, { [Op.or]: [{ organizationId }, { userId }] }),
        );
        await deleteEach(Organization, organizationId);
        await deleteEach(User, userId);
        // Codes outlive a replaced account.
        await deleteEach(EmailVerificationCode, await ids(EmailVerificationCode, ofThisFile));
      });
      await deleteMails(domain);
    },
  };
}
