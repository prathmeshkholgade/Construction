import { ExpressError } from '../../utils/ExpressError.js';
import { inTransaction } from '../../utils/inTransaction.js';
import { sendInBackground } from '../../utils/mailer.js';
import { verificationEmail } from './auth.emails.js';
import * as authRepository from './auth.repository.js';
import { emailTaken, lockUnverifiedUser } from './auth.service.js';
import { addCode, checkCodeLimits } from './code.service.js';
import * as emailRepository from './email.repository.js';
import { presentOnboarding } from './session.service.js';

/** Moves the user to the new address, replacing an account that never verified it (db.md, rule 9). */
async function moveToAddress(user, email, now, transaction) {
  const holder = await authRepository.lockUserByEmail(email, transaction);
  if (holder && (holder.emailVerifiedAt || holder.status !== 'active')) throw emailTaken();
  // The codes of the new address and of the user, before anything changes.
  await checkCodeLimits({ id: user.id, email }, now, transaction);
  if (holder && !(await authRepository.deleteUnverifiedUser(holder.id, transaction))) {
    throw emailTaken();
  }
  // Repeats the rule, because "verify" may have run since the check (db.md, rule 9, step 5).
  if (!(await emailRepository.changeUnverifiedEmail(user.id, email, transaction))) {
    throw new ExpressError('EMAIL_ALREADY_VERIFIED');
  }
  // The links went to the old address, which may belong to someone else.
  await emailRepository.closeResetLinks(user.id, now, transaction);
  user.set('email', email);
}

/**
 * Corrects the address before it is verified and emails a code to it. The same address again only
 * sends a new code, as resend does. The new access token ends when the one of the request does.
 */
export async function changeEmail({ user: { id }, tokenExpiresAt }, email) {
  const { code, session } = await inTransaction(
    async (transaction) => {
      const user = await lockUnverifiedUser(id, transaction);
      const now = new Date(); // after waiting for the lock
      if (user.email === email) await checkCodeLimits(user, now, transaction);
      else await moveToAddress(user, email, now, transaction);
      return {
        code: await addCode(user, now, transaction),
        session: await presentOnboarding(user, tokenExpiresAt, transaction),
      };
    },
    { retryDuplicates: true },
  );
  sendInBackground(verificationEmail({ to: email, code }));
  return session;
}
