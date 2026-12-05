import { authMessages } from '@construction/shared';
import { readCode, waitForMails } from '../../../backend/src/test/mail.js';
import { checkLook, sizes } from '../../fixtures/checkLook.js';
import { expect, PASSWORD, test } from '../../fixtures/test.js';
import { LoginPage } from '../../pages/auth/Login.page.js';
import { SignUpPage } from '../../pages/auth/SignUp.page.js';
import { VerifyEmailPage } from '../../pages/auth/VerifyEmail.page.js';

const otherThan = (code) => (code === '000000' ? '111111' : '000000');
let verifyEmail;
test.beforeEach(({ page }) => {
  verifyEmail = new VerifyEmailPage(page);
});

/** Logs in as a new user who has no code yet, so "Resend Code" works at once. */
async function openPage(page, addUser, changes) {
  const user = await addUser({ emailVerifiedAt: null, profileCompletedAt: null, ...changes });
  const login = new LoginPage(page);
  await login.open();
  await login.logIn(user.email, PASSWORD);
  await expect(page).toHaveURL('/verify-email');
  await expect(verifyEmail.code).toBeFocused();
  return user;
}

test('sign up and verify: the emailed code leads to the profile step', async ({ page, users }) => {
  const email = users.email();
  const signUp = new SignUpPage(page);
  await signUp.open();
  await signUp.signUp({
    fullName: 'Asha Rao',
    email,
    phoneNumber: '98765 43210',
    password: PASSWORD,
    confirmPassword: PASSWORD,
  });
  await expect(page.getByText(email)).toBeVisible();
  await expect(verifyEmail.resendButton).toBeDisabled();

  const code = readCode((await waitForMails(email))[0]);
  await page.keyboard.type(code);
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL('/onboarding/profile');
  await page.reload();
  await expect(page).toHaveURL('/onboarding/profile');
  await page.goto('/verify-email');
  await expect(page).toHaveURL('/onboarding/profile');
});

test('a wrong code is refused; a new one can be requested and works', async ({ page, addUser }) => {
  const { email } = await openPage(page, addUser);
  await verifyEmail.resendButton.click();
  await expect(page.getByRole('status')).toHaveText(authMessages.codeSent);
  const code = readCode((await waitForMails(email))[0]);
  await verifyEmail.verify(otherThan(code));
  await expect(verifyEmail.code).toHaveAccessibleDescription(authMessages.code.wrong);
  await expect(page.getByText(authMessages.code.wrong, { exact: true })).toBeVisible();
  await expect(verifyEmail.code).toBeFocused();
  await page.keyboard.type(code);
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL('/onboarding/profile');
});

test('the countdown goes on after a reload, and after leaving and logging in again', async ({
  page,
  addUser,
}) => {
  const { email } = await openPage(page, addUser);
  await verifyEmail.resendButton.click();
  const readSeconds = async () => {
    await expect(verifyEmail.resendButton).toHaveText(/^Resend in \d:\d\d$/);
    const [minutes, seconds] = (await verifyEmail.resendButton.textContent()).match(/\d+/g);
    return Number(minutes) * 60 + Number(seconds);
  };
  expect(await readSeconds()).toBeGreaterThan(50);
  await page.waitForTimeout(2100);
  await page.reload();
  expect(await readSeconds()).toBeLessThanOrEqual(58);

  await page.getByRole('button', { name: 'Log out' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Log out' }).click();
  await expect(page).toHaveURL('/login');
  await new LoginPage(page).logIn(email, PASSWORD);
  await expect(page).toHaveURL('/verify-email');
  expect(await readSeconds()).toBeLessThanOrEqual(58);
});

test('the form and the API reject the same codes with the same messages', async ({
  page,
  request,
  addUser,
}) => {
  const { email } = await openPage(page, addUser);
  const login = await request.post('/api/auth/login', { data: { email, password: PASSWORD } });
  const { accessToken } = (await login.json()).data;
  for (const [code, message] of [
    ['', authMessages.code.required],
    ['12345', authMessages.code.invalid],
    ['abcdef', authMessages.code.invalid],
  ]) {
    await verifyEmail.verify(code);
    await expect(verifyEmail.code).toHaveAccessibleDescription(message);
    await expect(page.getByText(message, { exact: true })).toBeVisible();
    const response = await request.post('/api/account/email/verify', {
      headers: { Authorization: `Bearer ${accessToken}` },
      data: { code },
    });
    expect(response.status()).toBe(422);
    expect((await response.json()).error.fields).toEqual({ code: [message] });
  }
});

test('verify email looks right at every size', async ({ page, addUser, users }) => {
  const email = users.email('asha.rao');
  await openPage(page, addUser, { email });
  // The address is different in every run.
  await page.getByText(email).evaluate((element) => {
    element.textContent = 'asha@example.test';
  });
  for (const size of sizes(780)) await checkLook(page, 'verify-email', size);
});
