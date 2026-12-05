import { PERMISSIONS } from '@construction/shared';
import { findMembershipsForCheck } from '../modules/auth/authorization.repository.js';
import { ExpressError } from '../utils/ExpressError.js';
import { assertVerifiedEmail } from './requireVerifiedEmail.js';

const KNOWN_PERMISSIONS = new Set(Object.values(PERMISSIONS));

/** The answer for a token whose organization gave no membership (contract, orders 3 and 4). */
function refuseWithoutMembership(memberships) {
  const allSuspended =
    memberships.length > 0 && memberships.every(({ status }) => status === 'suspended');
  throw new ExpressError(allSuspended ? 'ORGANIZATION_SUSPENDED' : 'ORGANIZATION_REQUIRED');
}

/**
 * After authenticate. Lets through a verified user whose role in the token's organization has
 * `permission` (or any role, without one), and sets req.auth.organizationId and
 * req.auth.permissions. Everything is read from the database on every request, in one query, so a
 * change works on the next request. The first problem decides the answer: 403
 * EMAIL_NOT_VERIFIED, ORGANIZATION_REQUIRED, ORGANIZATION_SUSPENDED, then FORBIDDEN.
 * An unknown permission name throws here, when the route is defined, so the API does not start.
 */
export function authorize(permission) {
  if (permission !== undefined && !KNOWN_PERMISSIONS.has(permission)) {
    throw new Error(`authorize: unknown permission ${JSON.stringify(permission)}`);
  }
  return async function checkPermission(req, _res, next) {
    assertVerifiedEmail(req.auth.user);
    const { user, tokenOrganizationId } = req.auth;
    const memberships = await findMembershipsForCheck(user.id, tokenOrganizationId);
    const active =
      tokenOrganizationId !== null &&
      memberships.find(({ organizationId }) => organizationId === tokenOrganizationId);
    if (!active) refuseWithoutMembership(memberships);
    if (active.status !== 'active') throw new ExpressError('ORGANIZATION_SUSPENDED');
    if (permission && !active.permissions.includes(permission)) throw new ExpressError('FORBIDDEN');
    req.auth.organizationId = active.organizationId;
    req.auth.permissions = [...active.permissions].sort();
    next();
  };
}
