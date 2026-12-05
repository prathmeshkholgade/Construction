import { ExpressError } from '../../utils/ExpressError.js';
import { inTransaction } from '../../utils/inTransaction.js';
import { formatOrganizationId } from '../../utils/publicIds.js';
import * as authRepository from './auth.repository.js';
import * as organizationRepository from './organization.repository.js';
import { imagePath, presentChangedUser } from './session.service.js';

const OWNER_ROLE = 'Super Administrator';

/** The organization object of the API contract, for the user who asks. */
export function presentOrganization(organization, { owner, role }) {
  return {
    id: organization.id,
    publicId: formatOrganizationId(organization.id),
    name: organization.name,
    type: organization.type,
    status: organization.status,
    businessEmail: organization.businessEmail,
    ownerName: owner.displayName ?? [owner.firstName, owner.lastName].filter(Boolean).join(' '),
    logoPath: imagePath('/organizations/current/logo', organization.logoFile),
    role,
    createdAt: organization.createdAt,
  };
}

/**
 * Creates the user's first organization with them as owner and Super Administrator, in one
 * transaction (db.md, rule 6). The user row is locked first, so a double click waits and then
 * gets 409 ORGANIZATION_EXISTS. The new session works for the organization at once, and its token
 * ends when the one of the request does. A new logo is deleted by uploadImage if this fails.
 */
export async function createOrganization(auth, fields, logoFile) {
  return inTransaction(async (transaction) => {
    const user = await authRepository.lockUser(auth.user.id, transaction);
    if (user?.status !== 'active') throw new ExpressError('UNAUTHORIZED');
    if (!user.emailVerifiedAt) throw new ExpressError('EMAIL_NOT_VERIFIED');
    if (!user.profileCompletedAt) throw new ExpressError('PROFILE_INCOMPLETE');
    if ((await authRepository.countMemberships(user.id, transaction)) > 0) {
      throw new ExpressError('ORGANIZATION_EXISTS');
    }
    const role = await organizationRepository.findBuiltInRole(OWNER_ROLE, transaction);
    const organization = await organizationRepository.createOrganization(
      { ...fields, ownerId: user.id, logoFile: logoFile ?? null },
      transaction,
    );
    await organizationRepository.createMembership(
      { userId: user.id, organization, role, lastUsedAt: new Date() },
      transaction,
    );
    const session = await presentChangedUser(
      user,
      { tokenExpiresAt: auth.tokenExpiresAt, tokenOrganizationId: organization.id },
      transaction,
    );
    return {
      organization: presentOrganization(organization, { owner: user, role: role.name }),
      session,
    };
  });
}

/** The organization of a membership that authorize found, with the role of this user in it. */
export async function getCurrentOrganization(userId, organizationId) {
  const membership = await organizationRepository.findMembershipWithOwner(userId, organizationId);
  if (!membership) throw new ExpressError('NOT_FOUND');
  const { organization, role } = membership;
  return presentOrganization(organization, { owner: organization.owner, role: role.name });
}

/** The logo file of the active organization, or null. */
export async function findLogoFile(organizationId) {
  const organization = await organizationRepository.findOrganizationById(organizationId);
  return organization?.logoFile ?? null;
}
