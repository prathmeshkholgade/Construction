import { authMessages } from '@construction/shared';
import { sendInBackground } from '../../utils/mailer.js';
import { ExpressError } from '../../utils/ExpressError.js';
import { inTransaction } from '../../utils/inTransaction.js';
import { comparePassword, hashPassword } from '../../utils/password.js';
import { createToken, hashToken } from '../../utils/tokens.js';
import { verificationEmail } from './auth.emails.js';
import * as authRepository from './auth.repository.js';
import { addCode, checkCodeLimits } from './code.service.js';
import { continueSession, endAllSessions, startSession } from './session.service.js';

// Compared when there is no password to check, so the response time does not show
// whether an account exists.
const unusedHash = hashPassword(createToken());

/** "Asha Devi Rao" becomes "Asha Devi" and "Rao". One word has no last name. */
function splitFullName(fullName) {
  const words = fullName.split(' ');
  const lastName = words.length > 1 ? words.pop() : null;
  return { firstName: words.join(' '), lastName };
}

const emailTaken = () =>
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
