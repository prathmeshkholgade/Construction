import { ONBOARDING_STEPS } from '@construction/shared';
import { signAccessToken } from '../../utils/jwt.js';
import { formatOrganizationId } from '../../utils/publicIds.js';
import { createToken, hashToken } from '../../utils/tokens.js';
import * as authRepository from './auth.repository.js';
import { findCodeWait } from './code.service.js';

const HOUR_MS = 60 * 60 * 1000;
const SESSION_MS = 24 * HOUR_MS;
const REUSE_GRACE_MS = 10 * 1000;
const REMEMBERED_SESSION_MS = 30 * 24 * HOUR_MS;

// The version in the address changes with the image, so the browser never shows an old one.
export const imagePath = (path, file) => (file ? `${path}?v=${file}` : null);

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
async function presentSession(user, membership, latestExpiry, transaction) {
  const nextStep = await findNextStep(user, membership, transaction);
  return {
    accessToken: signAccessToken({
      userId: user.id,
      organizationId: membership?.organizationId,
      latestExpiry,
    }),
    user: presentUser(user),
    nextStep,
    ...(nextStep === ONBOARDING_STEPS.verifyEmail && {
      resendInSeconds: (await findCodeWait(user, new Date(), transaction)).seconds,
    }),
    organization: membership && presentOrganization(membership),
    permissions: membership?.role.permissions.map(({ name }) => name).sort() ?? [],
  };
}

/** The organization used last becomes the active one. Null if there is none to open. */
async function openLastUsedOrganization(user, now, transaction) {
  const lastUsed = await authRepository.findLastUsedMembership(user.id, transaction);
  if (!lastUsed) return null;
  await authRepository.markMembershipUsed(lastUsed, now, transaction);
  return authRepository.findMembershipDetails({ id: lastUsed.id }, transaction);
}

/** The cookie has an end date only with "Remember this device". Else the browser drops it. */
const presentCookie = (token, { rememberDevice, expiresAt }) => ({
  token,
  expiresAt: rememberDevice ? expiresAt : undefined,
});

/**
 * Starts a session for a user whose row this transaction has locked.
 * `cookie` is the refresh token and, only with "Remember this device", its end date.
 */
export async function startSession(user, { rememberDevice, now }, transaction) {
  const membership = await openLastUsedOrganization(user, now, transaction);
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
    session: await presentSession(user, membership, expiresAt, transaction),
    cookie: presentCookie(token, { rememberDevice, expiresAt }),
  };
}

/**
 * Continues the session of a refresh token (db.md, "Sessions and refresh tokens"). Null when the
 * session is over. Then the transaction must still be committed, because reuse ends the session.
 * Without `cookie` the browser keeps the one it has.
 */
export async function continueSession(token, transaction) {
  const current = await authRepository.lockRefreshToken(hashToken(token), transaction);
  if (!current) return null;
  const { session } = current;
  const now = new Date(); // after waiting for the lock
  if (session.endedAt || session.expiresAt <= now) return null;
  const user = await authRepository.findUserById(session.userId, transaction);
  if (user.status !== 'active') return null;

  const isReplaced = current.replacedAt !== null;
  if (isReplaced && now - current.replacedAt > REUSE_GRACE_MS) {
    await session.update({ endedAt: now }, { transaction });
    return null;
  }

  let membership =
    session.organizationId &&
    (await authRepository.findMembershipDetails(
      { userId: user.id, organizationId: session.organizationId },
      transaction,
    ));
  if (!membership) {
    membership = await openLastUsedOrganization(user, now, transaction);
    const organizationId = membership?.organizationId ?? null;
    await session.update({ organizationId }, { transaction });
  }

  const next = { session: await presentSession(user, membership, session.expiresAt, transaction) };
  if (!isReplaced) {
    const nextToken = createToken();
    await authRepository.replaceRefreshToken(current, hashToken(nextToken), now, transaction);
    next.cookie = presentCookie(nextToken, session);
  }
  return next;
}

/** The session object for a user without an organization, with a token that ends like the old one. */
export function presentOnboarding(user, tokenExpiresAt, transaction) {
  return presentSession(user, null, tokenExpiresAt, transaction);
}

/**
 * The session object after a change to the user, with a token that ends like the old one. It keeps
 * the organization of the old token while the user is still a member of it.
 */
export async function presentChangedUser(
  user,
  { tokenExpiresAt, tokenOrganizationId },
  transaction,
) {
  const membership =
    tokenOrganizationId &&
    (await authRepository.findMembershipDetails(
      { userId: user.id, organizationId: tokenOrganizationId },
      transaction,
    ));
  return presentSession(user, membership || null, tokenExpiresAt, transaction);
}

/** Locks the user first, so a login that is still running cannot slip through. */
export async function endAllSessions(userId, transaction) {
  await authRepository.lockUser(userId, transaction);
  await authRepository.endSessionsOfUser(userId, new Date(), transaction);
}
