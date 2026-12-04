import { authMessages } from '@construction/shared';
import { Session } from '../../../backend/src/models/index.js';
import { expect, PASSWORD, test } from '../../fixtures/test.js';
import { LoginPage } from '../../pages/auth/Login.page.js';

const ONE_DAY = 24 * 60 * 60;
let login;
let user;
test.beforeEach(async ({ page, addUser }) => {
  user = await addUser();
  login = new LoginPage(page);
  await login.open();
});

test('a reload and a new tab keep the login, and the login page never flashes', async ({
  page,
  context,
}) => {
  await login.logIn(user.email, PASSWORD);
  await expect(page).toHaveURL('/onboarding/organization');
  const url = page.url();

  await page.addInitScript(() => {
    window.hasSeenLogin = false;
    new MutationObserver(() => {
      if (document.body?.textContent.includes('Welcome Back')) window.hasSeenLogin = true;
    }).observe(document, { childList: true, subtree: true });
  });
  await page.reload();
  const heading = { name: 'Create your organization' };
  await expect(page.getByRole('heading', heading)).toBeVisible();
  expect(await page.evaluate(() => window.hasSeenLogin)).toBe(false);

  const tabs = await Promise.all([context.newPage(), context.newPage()]);
  await Promise.all(tabs.map((tab) => tab.goto(url)));
  for (const tab of tabs) await expect(tab.getByRole('heading', heading)).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', heading)).toBeVisible();
});

for (const isRemembered of [true, false]) {
  test(`the cookie outlives the browser only with "Remember this device" (${isRemembered})`, async ({
    page,
    context,
  }) => {
    if (isRemembered) await page.getByLabel('Remember this device').check();
    await login.logIn(user.email, PASSWORD);
    await expect(page).toHaveURL('/onboarding/organization');
    await page.reload();
    await expect(page.getByRole('heading', { name: 'Create your organization' })).toBeVisible();
    const [cookie] = await context.cookies(new URL('/api/auth/refresh', page.url()).href);
    const days = (cookie.expires - Date.now() / 1000) / ONE_DAY;
    if (isRemembered) expect(days).toBeCloseTo(30, 1);
    else expect(cookie.expires).toBe(-1);
  });
}

test('an ended session leads to the login page with the message, and back afterwards', async ({
  page,
}) => {
  await login.logIn(user.email, PASSWORD);
  await expect(page).toHaveURL('/onboarding/organization');
  await Session.update({ endedAt: new Date() }, { where: { userId: user.id } });
  await page.reload();
  await expect(page).toHaveURL('/login');
  await expect(login.alert).toHaveText(authMessages.sessionEnded);
  await login.logIn(user.email, PASSWORD);
  await expect(page).toHaveURL('/onboarding/organization');
});
