import { ONBOARDING_STEPS } from '@construction/shared';
import { signAccessToken } from '../../utils/jwt.js';
import { formatOrganizationId } from '../../utils/publicIds.js';
import { createToken, hashToken } from '../../utils/tokens.js';
import * as authRepository from './auth.repository.js';

const HOUR_MS = 60 * 60 * 1000;
const SESSION_MS = 24 * HOUR_MS;
const REMEMBERED_SESSION_MS = 30 * 24 * HOUR_MS;

// The version in the address changes with the image, so the browser never shows an old one.
const imagePath = (path, file) => (file ? `${path}?v=${file}` : null);

function presentUser(user) {
  return {
    id: user.id,
    email: user.email,
    firstName: user.firstName,
    lastName: user.lastName,
    displayName: user.displayName,
    name: user.displayName ?? [user.firstName, user.lastName].filter(Boolean).join(' '),
    phoneCountry: user.phoneCountry,
    phoneNumber: user.phoneNumber,
    jobTitle: user.jobTitle,
    department: user.department,
    photoPath: imagePath('/account/photo', user.photoFile),
  };
}

function presentOrganization({ organization, role }) {
  return {
    id: organization.id,
    publicId: formatOrganizationId(organization.id),
    name: organization.name,
    logoPath: imagePath('/organizations/current/logo', organization.logoFile),
    role: role.name,
  };
}

async function findNextStep(user, membership, transaction) {
  if (!user.emailVerifiedAt) return ONBOARDING_STEPS.verifyEmail;
  if (!user.profileCompletedAt) return ONBOARDING_STEPS.profile;
  // Someone whose organizations are all suspended has finished onboarding too.
  if (membership || (await authRepository.countMemberships(user.id, transaction)) > 0) return null;
  return ONBOARDING_STEPS.organization;
}

/** The session object of the API contract. Pass a membership with its details, or null. */
async function presentSession(user, membership, transaction) {
  return {
    accessToken: signAccessToken({
      userId: user.id,
      organizationId: membership?.organizationId,
    }),
    user: presentUser(user),
    nextStep: await findNextStep(user, membership, transaction),
    organization: membership && presentOrganization(membership),
    permissions: membership?.role.permissions.map(({ name }) => name).sort() ?? [],
  };
}

/**
 * Starts a session for a user whose row this transaction has locked.
 * `cookie` is the refresh token and, only with "Remember this device", its end date.
 */
export async function startSession(user, { rememberDevice, now }, transaction) {
  const lastUsed = await authRepository.findLastUsedMembership(user.id, transaction);
  if (lastUsed) await authRepository.markMembershipUsed(lastUsed, now, transaction);
  const membership =
    lastUsed && (await authRepository.findMembershipDetails(lastUsed.id, transaction));

  const token = createToken();
  const lifetime = rememberDevice ? REMEMBERED_SESSION_MS : SESSION_MS;
  const expiresAt = new Date(now.getTime() + lifetime);
  await authRepository.createSession(
    {
      userId: user.id,
      organizationId: membership?.organizationId ?? null,
      rememberDevice,
      expiresAt,
      tokenHash: hashToken(token),
    },
    transaction,
  );
  return {
    session: await presentSession(user, membership, transaction),
    cookie: { token, expiresAt: rememberDevice ? expiresAt : undefined },
  };
}
