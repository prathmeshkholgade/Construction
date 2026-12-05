import { randomUUID } from 'node:crypto';
import { mkdir, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import nodemailer from 'nodemailer';
import { env } from '../config/env.js';
import { backendRoot } from '../config/loadEnv.cjs';
import { logger } from './logger.js';

const TIMEOUT_MS = 15_000;
const mailDir = path.resolve(backendRoot, env.MAIL_DIR);

async function writeToFile(mail) {
  await mkdir(mailDir, { recursive: true });
  const file = path.join(mailDir, `${Date.now()}-${randomUUID()}.json`);
  // Renamed when it is complete, so a reader never sees half an email.
  await writeFile(`${file}.tmp`, JSON.stringify(mail, null, 2));
  await rename(`${file}.tmp`, file);
}

function createSmtpSender() {
  const transport = nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure: env.SMTP_SECURE,
    requireTLS: true, // never send the password or a code over a plain connection
    auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
    connectionTimeout: TIMEOUT_MS,
    greetingTimeout: TIMEOUT_MS,
    socketTimeout: TIMEOUT_MS,
  });
  return (mail) => transport.sendMail({ from: env.MAIL_FROM, ...mail });
}

/** mail: { to, subject, text, html }. Rejects when the mail server does not accept it. */
export const sendMail = env.MAIL_DRIVER === 'file' ? writeToFile : createSmtpSender();

/**
 * For use after a commit: the answer does not wait for the mail server, and a failure is only
 * logged. Without the email itself or the server's text, which can hold codes and addresses.
 */
export function sendInBackground(mail, send = sendMail) {
  return send(mail).catch(({ code, responseCode, command }) => {
    logger.error({ code, responseCode, command }, `Email not sent: ${mail.subject}`);
  });
}
