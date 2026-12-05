import { readdir, readFile, rm } from 'node:fs/promises';
import path from 'node:path';

// Emails that MAIL_DRIVER=file wrote. setupEnv.js sets the folder.
async function readMails() {
  const dir = process.env.MAIL_DIR;
  const files = await readdir(dir).catch(() => []);
  const mails = await Promise.all(
    files
      .filter((file) => file.endsWith('.json'))
      .sort()
      .map(async (name) => {
        const file = path.join(dir, name);
        // Another test file may delete its own emails at the same moment.
        const content = await readFile(file, 'utf8').catch(() => null);
        return content && { ...JSON.parse(content), file };
      }),
  );
  return mails.filter(Boolean);
}

/** Waits until this many emails to the address exist, because they are sent in the background. */
export async function waitForMails(to, count = 1) {
  const end = Date.now() + 5000;
  for (;;) {
    const mails = (await readMails()).filter((mail) => mail.to === to);
    if (mails.length >= count) return mails;
    if (Date.now() > end) throw new Error(`${mails.length} of ${count} emails arrived`);
    await new Promise((resolve) => {
      setTimeout(resolve, 50);
    });
  }
}

export const readCode = (mail) => /^\d{6}$/m.exec(mail.text)[0];

export async function deleteMails(domain) {
  const mails = (await readMails()).filter(({ to }) => to.endsWith(`@${domain}`));
  await Promise.all(mails.map(({ file }) => rm(file, { force: true })));
}
