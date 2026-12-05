import { authMessages, ERROR_CODES } from '@construction/shared';
import { PasswordReset } from '../../../backend/src/models/index.js';
import { createPasswordReset } from '../../../backend/src/test/factories.js';
import { waitForMails } from '../../../backend/src/test/mail.js';
import { createToken, hashToken } from '../../../backend/src/utils/tokens.js';
import { checkLook, sizes } from '../../fixtures/checkLook.js';
import { expect, PASSWORD, test } from '../../fixtures/test.js';
import { ForgotPasswordPage } from '../../pages/auth/ForgotPassword.page.js';
import { LoginPage } from '../../pages/auth/Login.page.js';
import { ResetPasswordPage } from '../../pages/auth/ResetPassword.page.js';

// Check link and reset share a limit of 20 per IP address in 15 minutes, and every browser test
// comes from the same address. These tests use 8 of them.
const NEW_PASSWORD = 'tower2026';
const readLink = (mail) => /^http\S+\/reset-password\?token=[\w-]{43}$/m.exec(mail.text)[0];
let forgot;
let reset;
test.beforeEach(({ page }) => {
  forgot = new ForgotPasswordPage(page);
  reset = new ResetPasswordPage(page);
});

/** A link that can be used now, without an email. */
async function addLink(user) {
  const token = createToken();
  await createPasswordReset(undefined, user, { tokenHash: hashToken(token) });
  return token;
}

test('ask for a link, set a new password and log in with it; the old one fails', async ({
  page,
  addUser,
}) => {
  const user = await addUser();
  await forgot.open();
  await forgot.ask(user.email);
  await expect(forgot.sentHeading).toBeVisible();
  await expect(page.getByText(user.email)).toBeVisible();
  await expect(forgot.resendButton).toBeDisabled();

  const link = readLink((await waitForMails(user.email))[0]);
  expect(link.startsWith(new URL('/', page.url()).href)).toBe(true);
  await page.goto(link);
  await expect(reset.heading).toBeVisible();
  await expect(page).toHaveURL('/reset-password'); // the token left the address bar
  await page.reload();
  await expect(reset.heading).toBeVisible();

  await reset.reset(NEW_PASSWORD);
  await expect(reset.successHeading).toBeVisible();
  await expect(page).toHaveURL('/reset-password/success');
  await page.getByRole('link', { name: 'Sign In' }).click();

  const login = new LoginPage(page);
  await login.logIn(user.email, PASSWORD);
  await expect(login.alert).toHaveText(ERROR_CODES.INVALID_CREDENTIALS.message);
  await login.logIn(user.email, NEW_PASSWORD);
  await expect(page).toHaveURL('/onboarding/organization');
});

test('an expired link offers a new one', async ({ page, addUser }) => {
  const user = await addUser();
  await forgot.open();
  await forgot.ask(user.email);
  const link = readLink((await waitForMails(user.email))[0]);
  await PasswordReset.update({ expiresAt: new Date() }, { where: { userId: user.id } });

  await page.goto(link);
  await expect(reset.invalidHeading).toBeVisible();
  await expect(page.getByText(ERROR_CODES.RESET_LINK_INVALID.message)).toBeVisible();
  await reset.newLinkButton.click();
  await expect(forgot.heading).toBeVisible();
});

test('the forms and the API reject the same input with the same messages', async ({
  page,
  request,
  addUser,
}) => {
  await forgot.open();
  for (const [email, message] of [
    ['', authMessages.email.required],
    ['asha', authMessages.email.invalid],
  ]) {
    await forgot.ask(email);
    await expect(forgot.email).toHaveAccessibleDescription(message);
    await expect(page.getByText(message, { exact: true })).toBeVisible();
    const response = await request.post('/api/auth/password/forgot', { data: { email } });
    expect(response.status()).toBe(422);
    expect((await response.json()).error.fields).toEqual({ email: [message] });
  }

  const token = await addLink(await addUser());
  await reset.open(token);
  await expect(reset.heading).toBeVisible();
  const cases = [
    [
      '',
      '',
      {
        password: authMessages.password.required,
        confirmPassword: authMessages.confirmPassword.required,
      },
    ],
    ['abc1', 'abc1', { password: authMessages.password.min }],
    ['abcdefgh', 'abcdefgh', { password: authMessages.password.letterAndNumber }],
    [NEW_PASSWORD, 'tower2027', { confirmPassword: authMessages.confirmPassword.mismatch }],
  ];
  for (const [password, confirmPassword, messages] of cases) {
    await reset.reset(password, confirmPassword);
    for (const [field, message] of Object.entries(messages)) {
      await expect(reset[field]).toHaveAccessibleDescription(message);
      await expect(page.getByText(message, { exact: true })).toBeVisible();
    }
    const response = await request.post('/api/auth/password/reset', {
      data: { token, password, confirmPassword },
    });
    expect(response.status()).toBe(422);
    expect((await response.json()).error.fields).toEqual(
      Object.fromEntries(Object.entries(messages).map(([field, message]) => [field, [message]])),
    );
  }
});

test('every screen of the reset looks right at every size', async ({ page, addUser, users }) => {
  const look = async (name) => {
    for (const size of sizes(780)) await checkLook(page, name, size);
    await page.setViewportSize({ width: 1440, height: 780 });
  };

  await page.clock.setFixedTime(new Date('2026-12-05T10:00:00Z')); // so the countdown stands still
  await forgot.open();
  await look('forgot-password');

  await forgot.ask(users.email('asha.rao'));
  await expect(forgot.sentHeading).toBeVisible();
  // The address is different in every run.
  await page.getByText(/^asha\.rao@/).evaluate((element) => {
    element.textContent = 'asha@example.test';
  });
  await look('reset-link-sent');

  await reset.open(await addLink(await addUser()));
  await expect(reset.heading).toBeVisible();
  await look('reset-password');

  await reset.open('not-a-real-link'); // a 422, which the limit does not count
  await expect(reset.invalidHeading).toBeVisible();
  await look('reset-link-invalid');

  await page.goto('/reset-password/success');
  await expect(reset.successHeading).toBeVisible();
  await look('reset-success');
});
