import { randomUUID } from 'node:crypto';
import { Op } from 'sequelize';
import { Organization, OrganizationMember, Project, User } from '../models/index.js';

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
      const users = await User.findAll({ where: { email: { [Op.like]: `%@${domain}` } } });
      const ownerId = users.map(({ id }) => id);
      const organizations = await Organization.findAll({ where: { ownerId } });
      const organizationId = organizations.map(({ id }) => id);
      await Project.destroy({ where: { organizationId } });
      await OrganizationMember.destroy({
        where: { [Op.or]: [{ organizationId }, { userId: ownerId }] },
      });
      await Organization.destroy({ where: { id: organizationId } });
      await User.destroy({ where: { id: ownerId } });
    },
  };
}
