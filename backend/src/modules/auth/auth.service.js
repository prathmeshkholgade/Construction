import { authMessages } from '@construction/shared';
import { sendInBackground } from '../../utils/mailer.js';
import { ExpressError } from '../../utils/ExpressError.js';
import { inTransaction } from '../../utils/inTransaction.js';
import { comparePassword, hashPassword } from '../../utils/password.js';
import { createToken, hashToken } from '../../utils/tokens.js';
import { verificationEmail } from './auth.emails.js';
import * as authRepository from './auth.repository.js';
import { addCode, checkCode, checkCodeLimits, findCodeWait } from './code.service.js';
import {
  continueSession,
  endAllSessions,
  presentOnboarding,
  startSession,
} from './session.service.js';

// Compared when there is no password to check, so the response time does not show
// whether an account exists.
const unusedHash = hashPassword(createToken());

/** "Asha Devi Rao" becomes "Asha Devi" and "Rao". One word has no last name. */
function splitFullName(fullName) {
  const words = fullName.split(' ');
  const lastName = words.length > 1 ? words.pop() : null;
  return { firstName: words.join(' '), lastName };
}

export const emailTaken = () =>
  new ExpressError('VALIDATION_ERROR', { fields: { email: [authMessages.email.taken] } });

/** Replaces an account with this address that was never verified (db.md, rule 9). */
export async function signUp({ fullName, email, phoneCountry, phoneNumber, password }) {
  const passwordHash = await hashPassword(password);
  const { code, ...result } = await inTransaction(
    async (transaction) => {
      const holder = await authRepository.lockUserByEmail(email, transaction);
      if (holder && (holder.emailVerifiedAt || holder.status !== 'active')) throw emailTaken();
      const now = new Date(); // after waiting for the lock
      await checkCodeLimits({ email }, now, transaction);
      if (holder && !(await authRepository.deleteUnverifiedUser(holder.id, transaction))) {
        throw emailTaken();
      }
      const user = await authRepository.createUser(
        { ...splitFullName(fullName), email, phoneCountry, phoneNumber, passwordHash },
        transaction,
      );
      return {
        code: await addCode(user, now, transaction),
        ...(await startSession(user, { rememberDevice: false, now }, transaction)),
      };
    },
    { retryDuplicates: true },
  );
  sendInBackground(verificationEmail({ to: email, code }));
  return result;
}

export async function login({ email, password, rememberDevice }) {
  const found = await authRepository.findUserByEmail(email);
  const matches = await comparePassword(password, found?.passwordHash ?? (await unusedHash));
  if (!found?.passwordHash || !matches) throw new ExpressError('INVALID_CREDENTIALS');

  return inTransaction(async (transaction) => {
    // Read again: a password reset or a block may have finished during the comparison.
    const user = await authRepository.lockUser(found.id, transaction);
    if (user?.passwordHash !== found.passwordHash) throw new ExpressError('INVALID_CREDENTIALS');
    if (user.status !== 'active') throw new ExpressError('ACCOUNT_BLOCKED');
    return startSession(user, { rememberDevice, now: new Date() }, transaction);
  });
}

/** Null when the session of this token is over. */
export async function refresh(token) {
  // cookie-parser turns a cookie that starts with "j:" into an object.
  if (typeof token !== 'string') return null;
  return inTransaction((transaction) => continueSession(token, transaction));
}

export async function logoutAll(userId) {
  await inTransaction((transaction) => endAllSessions(userId, transaction));
}

/** Also fine without a token, or with one whose session has ended. */
export async function logout(token) {
  if (typeof token === 'string') {
    await authRepository.endSessionByTokenHash(hashToken(token), new Date());
  }
}

/** Checks again after waiting for the lock: the user may have been verified, blocked or replaced. */
export async function lockUnverifiedUser(id, transaction) {
  const user = await authRepository.lockUser(id, transaction);
  if (user?.status !== 'active') throw new ExpressError('UNAUTHORIZED');
  if (user.emailVerifiedAt) throw new ExpressError('EMAIL_ALREADY_VERIFIED');
  return user;
}

export async function verifyEmail({ user: { id }, tokenExpiresAt }, code) {
  const { session, problem } = await inTransaction(async (transaction) => {
    const user = await lockUnverifiedUser(id, transaction);
    const now = new Date();
    const message = await checkCode(user, code, now, transaction);
    if (message) return { problem: message }; // commits the wrong attempt
    await user.update({ emailVerifiedAt: now }, { transaction });
    return { session: await presentOnboarding(user, tokenExpiresAt, transaction) };
  });
  if (problem) throw new ExpressError('VALIDATION_ERROR', { fields: { code: [problem] } });
  return session;
}

export async function resendCode(userId) {
  const { email, code, resendInSeconds } = await inTransaction(async (transaction) => {
    const user = await lockUnverifiedUser(userId, transaction);
    const now = new Date();
    await checkCodeLimits(user, now, transaction);
    return {
      email: user.email,
      code: await addCode(user, now, transaction),
      resendInSeconds: (await findCodeWait(user, now, transaction)).seconds,
    };
  });
  sendInBackground(verificationEmail({ to: email, code }));
  return { resendInSeconds };
}
