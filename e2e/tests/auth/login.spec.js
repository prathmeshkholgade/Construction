import { authMessages, ERROR_CODES } from '@construction/shared';
import { expect, PASSWORD, test } from '../../fixtures/test.js';
import { LoginPage } from '../../pages/auth/Login.page.js';

let login;
test.beforeEach(async ({ page }) => {
  login = new LoginPage(page);
  await login.open();
});

test('log in, then log out after the confirmation', async ({ page, context, addUser }) => {
  const user = await addUser();
  await login.logIn(user.email, PASSWORD);
  await expect(page).toHaveURL('/onboarding/organization');
  const [cookie] = await context.cookies(new URL('/api/auth/refresh', page.url()).href);
  expect(cookie).toMatchObject({ name: 'refresh_token', httpOnly: true, path: '/api/auth' });

  await page.getByRole('button', { name: 'Log out' }).click();
  const dialog = page.getByRole('dialog', { name: 'Log out?' });
  await expect(dialog).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();

  await page.getByRole('button', { name: 'Log out' }).click();
  await dialog.getByRole('button', { name: 'Log out' }).click();
  await expect(page).toHaveURL('/login');
  expect(await context.cookies(new URL('/api/auth/refresh', page.url()).href)).toEqual([]);
});

test('a wrong password and an unknown email show the same message', async ({ addUser }) => {
  const user = await addUser();
  for (const email of [user.email, `nobody-${user.email}`]) {
    await login.logIn(email, 'building2');
    await expect(login.alert).toHaveText(ERROR_CODES.INVALID_CREDENTIALS.message);
    await login.open();
  }
});

test('a blocked user sees the reason', async ({ addUser }) => {
  const user = await addUser({ status: 'blocked' });
  await login.logIn(user.email, PASSWORD);
  await expect(login.alert).toHaveText(ERROR_CODES.ACCOUNT_BLOCKED.message);
});

test('the form and the API reject the same input with the same messages', async ({ request }) => {
  const cases = [
    ['', '', { email: authMessages.email.required, password: authMessages.password.required }],
    ['asha', 'x', { email: authMessages.email.invalid }],
  ];
  for (const [email, password, messages] of cases) {
    await login.logIn(email, password);
    for (const [field, message] of Object.entries(messages)) {
      await expect(login[field]).toHaveAccessibleDescription(message);
      await expect(login.page.getByText(message, { exact: true })).toBeVisible();
    }
    const response = await request.post('/api/auth/login', { data: { email, password } });
    expect(response.status()).toBe(422);
    const { error } = await response.json();
    expect(error.fields).toEqual(
      Object.fromEntries(Object.entries(messages).map(([field, message]) => [field, [message]])),
    );
  }
});

for (const [width, height] of [
  [1440, 780], // the Figma frame
  [1366, 768],
  [1280, 720],
  [1024, 768],
  [768, 1024],
  [375, 812],
]) {
  test(`looks right at ${width}x${height}, without scrolling`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.evaluate(() => document.fonts.ready);
    const overflow = await page.evaluate(() => {
      const { scrollWidth, scrollHeight } = document.documentElement;
      return [scrollWidth - window.innerWidth, scrollHeight - window.innerHeight];
    });
    expect(overflow).toEqual([0, 0]);
    await expect(page).toHaveScreenshot(`login-${width}.png`);
  });
}
