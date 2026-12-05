import { Organization, OrganizationMember, Role } from '../../models/index.js';

export function createOrganization(organization, transaction) {
  return Organization.create(organization, { transaction });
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
