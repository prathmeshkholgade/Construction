import { randomUUID } from 'node:crypto';
import { Op } from 'sequelize';
import {
  AssignedPerson,
  EmailVerificationCode,
  Milestone,
  Organization,
  OrganizationMember,
  Partner,
  PartnerContact,
  Project,
  ProjectPartner,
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
        // Project module rows first: every key is RESTRICT.
        const projectId = await ids(Project, { organizationId });
        const projectPartnerId = await ids(ProjectPartner, { projectId });
        await deleteEach(AssignedPerson, await ids(AssignedPerson, { projectPartnerId }));
        await deleteEach(ProjectPartner, projectPartnerId);
        await deleteEach(Milestone, await ids(Milestone, { projectId }));
        await deleteEach(Project, projectId);
        const partnerId = await ids(Partner, { organizationId });
        // The primary contact pointer closes a cycle: clear it before deleting contacts.
        for (const id of partnerId) {
          await Partner.update({ primaryContactId: null }, { where: { id }, transaction });
        }
        await deleteEach(PartnerContact, await ids(PartnerContact, { partnerId }));
        await deleteEach(Partner, partnerId);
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
