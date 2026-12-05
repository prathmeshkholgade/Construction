import { Organization, OrganizationMember, Role, User } from '../../models/index.js';

/** Read back after the insert, so createdAt is the stored value (whole seconds), as on a read. */
export async function createOrganization(organization, transaction) {
  const created = await Organization.create(organization, { transaction });
  return created.reload({ transaction });
}

/** One of the built-in roles, such as "Super Administrator". */
export function findBuiltInRole(name, transaction) {
  return Role.findOne({ where: { organizationId: null, name }, transaction });
}

/** lastUsedAt makes it the organization that the next refresh and login open. */
export function createMembership({ userId, organization, role, lastUsedAt }, transaction) {
  return OrganizationMember.create(
    {
      userId,
      organizationId: organization.id,
      roleId: role.id,
      roleScopeId: role.organizationId ?? 0,
      lastUsedAt,
    },
    { transaction },
  );
}

export function findOrganizationById(id) {
  return Organization.findByPk(id);
}

/** A membership with its organization, the organization's owner and the role. */
export function findMembershipWithOwner(userId, organizationId) {
  return OrganizationMember.findOne({
    where: { userId, organizationId },
    include: [
      {
        model: Organization,
        as: 'organization',
        include: {
          model: User,
          as: 'owner',
          attributes: ['id', 'firstName', 'lastName', 'displayName'],
        },
      },
      { model: Role, as: 'role', attributes: ['id', 'name'] },
    ],
  });
}
