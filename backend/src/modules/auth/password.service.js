import { ExpressError } from '../../utils/ExpressError.js';
import { inTransaction } from '../../utils/inTransaction.js';
import { sendInBackground } from '../../utils/mailer.js';
import { hashPassword } from '../../utils/password.js';
import { createToken, hashToken } from '../../utils/tokens.js';
import { resetPasswordEmail } from './auth.emails.js';
import * as authRepository from './auth.repository.js';
import * as passwordRepository from './password.repository.js';
import { endAllSessions } from './session.service.js';

const MINUTE_MS = 60 * 1000;
const LINK_LIFETIME_MS = 30 * MINUTE_MS;
const RESEND_AFTER_MS = MINUTE_MS;

const linkInvalid = () => new ExpressError('RESET_LINK_INVALID');
const isOpen = (link, now) => !link.usedAt && link.expiresAt > now;

/**
 * Always ends the same way, whether or not a link was sent, so nobody can find out which
 * accounts exist (db.md, rule 14). The email goes after the commit, without waiting for it.
 */
export async function forgotPassword({ email }) {
  const mail = await inTransaction(async (transaction) => {
    const user = await authRepository.lockUserByEmail(email, transaction);
    if (user?.status !== 'active') return null;
    const now = new Date(); // after waiting for the lock
    const newest = await passwordRepository.findNewestReset(user.id, transaction);
    if (newest && now - newest.createdAt < RESEND_AFTER_MS) return null;

    const token = createToken();
    await passwordRepository.createReset(
      {
        userId: user.id,
        tokenHash: hashToken(token),
        createdAt: now,
        expiresAt: new Date(now.getTime() + LINK_LIFETIME_MS),
      },
      transaction,
    );
    return resetPasswordEmail({ to: user.email, token });
  });
  if (mail) sendInBackground(mail);
}

/** Only reads: the link stays open. */
export async function checkResetLink({ token }) {
  const link = await passwordRepository.findResetByTokenHash(hashToken(token));
  const user = link && (await authRepository.findUserById(link.userId));
  if (!link || !isOpen(link, new Date()) || user?.status !== 'active') throw linkInvalid();
}

/**
 * Locks the user, then the link, so two uses at the same moment succeed once. Sets the password,
 * closes every open link and ends every session. The email stays as verified as it was.
 */
export async function resetPassword({ token, password }) {
  // Before the transaction, so the locks are not held while bcrypt works.
  const passwordHash = await hashPassword(password);
  await inTransaction(async (transaction) => {
    const found = await passwordRepository.findResetByTokenHash(hashToken(token), transaction);
    if (!found) throw linkInvalid();
    const user = await authRepository.lockUser(found.userId, transaction);
    const link = await passwordRepository.lockReset(found.id, transaction);
    const now = new Date(); // after waiting for the locks
    if (!link || !isOpen(link, now) || user?.status !== 'active') throw linkInvalid();

    await passwordRepository.setPasswordHash(user.id, passwordHash, transaction);
    await passwordRepository.closeOpenResets(user.id, now, transaction);
    await endAllSessions(user.id, transaction);
  });
}
