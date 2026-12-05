import { authMessages } from '@construction/shared';
import { ExpressError } from '../../utils/ExpressError.js';
import { createCode, hashCode } from '../../utils/tokens.js';
import * as authRepository from './auth.repository.js';

const SECOND_MS = 1000;
const MINUTE_MS = 60 * SECOND_MS;
const HOUR_MS = 60 * MINUTE_MS;
const CODE_LIFETIME_MS = 10 * MINUTE_MS;
const RESEND_AFTER_MS = MINUTE_MS;
const CODES_PER_HOUR = 5;
const MAX_WRONG_ATTEMPTS = 5;

/**
 * Seconds until a new code can be sent, and the message for someone who asks earlier. Counts the
 * codes of the user and of the address (db.md, rule 8). Without an id only those of the address.
 */
export async function findCodeWait({ id, email }, now, transaction) {
  const filter = { since: new Date(now.getTime() - HOUR_MS), limit: CODES_PER_HOUR };
  const lists = [await authRepository.findNewestCodes({ email }, filter, transaction)];
  if (id) lists.push(await authRepository.findNewestCodes({ userId: id }, filter, transaction));

  const waits = lists.flatMap((codes) => [
    { from: codes[0], length: RESEND_AFTER_MS, message: authMessages.waitForCode },
    { from: codes[CODES_PER_HOUR - 1], length: HOUR_MS, message: authMessages.tooManyCodes },
  ]);
  let longest = { seconds: 0, message: null };
  for (const { from, length, message } of waits) {
    const left = from ? from.createdAt.getTime() + length - now.getTime() : 0;
    const seconds = Math.ceil(left / SECOND_MS);
    if (seconds > longest.seconds) longest = { seconds, message };
  }
  return longest;
}

export async function checkCodeLimits(user, now, transaction) {
  const { seconds, message } = await findCodeWait(user, now, transaction);
  if (seconds > 0) throw new ExpressError('TOO_MANY_REQUESTS', { message, retryAfter: seconds });
}

/** Stores a new code for the user's address and returns it. Email it after the commit. */
export async function addCode({ id, email }, now, transaction) {
  const code = createCode();
  await authRepository.createCode(
    {
      userId: id,
      email,
      codeHash: hashCode(code),
      createdAt: now,
      expiresAt: new Date(now.getTime() + CODE_LIFETIME_MS),
    },
    transaction,
  );
  return code;
}

/**
 * Compares with the newest code of a user whose row this transaction has locked. Returns null when
 * it is right, else the message. Then the transaction must still be committed, to count the attempt.
 */
export async function checkCode({ id, email }, code, now, transaction) {
  const { wrong, expired, noAttemptsLeft } = authMessages.code;
  const newest = await authRepository.lockNewestCode(id, transaction);
  if (newest?.email !== email || newest.expiresAt <= now) return expired;
  if (newest.failedAttempts >= MAX_WRONG_ATTEMPTS) return noAttemptsLeft;
  if (newest.codeHash === hashCode(code)) return null;
  await newest.increment('failedAttempts', { transaction });
  return newest.failedAttempts + 1 >= MAX_WRONG_ATTEMPTS ? noAttemptsLeft : wrong;
}
