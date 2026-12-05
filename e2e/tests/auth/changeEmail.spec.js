import { authMessages } from '@construction/shared';
import { readCode, waitForMails } from '../../../backend/src/test/mail.js';
import { checkLook, sizes } from '../../fixtures/checkLook.js';
import { expect, PASSWORD, test } from '../../fixtures/test.js';
import { ChangeEmailPage } from '../../pages/auth/ChangeEmail.page.js';
import { LoginPage } from '../../pages/auth/Login.page.js';
import { VerifyEmailPage } from '../../pages/auth/VerifyEmail.page.js';

let verifyEmail;
let changeEmail;
test.beforeEach(({ page }) => {
  verifyEmail = new VerifyEmailPage(page);
  changeEmail = new ChangeEmailPage(page);
});

/** Logs in as a new user who has no code yet, and opens "Change" on the verify page. */
async function openPage(page, addUser) {
  const user = await addUser({ emailVerifiedAt: null, profileCompletedAt: null });
  const login = new LoginPage(page);
  await login.open();
  await login.logIn(user.email, PASSWORD);
  await expect(page).toHaveURL('/verify-email');
  await page.getByRole('link', { name: 'Change' }).click();
  await expect(page).toHaveURL('/verify-email/change');
  await expect(changeEmail.email).toHaveValue(user.email);
  await expect(changeEmail.email).toBeFocused();
  return user;
}

test('change the email and verify with the code sent to the new address', async ({
  page,
  addUser,
  users,
}) => {
  const user = await openPage(page, addUser);
  const email = users.email();
  await changeEmail.change(email);
  await expect(page).toHaveURL('/verify-email');
  await expect(page.getByText(email)).toBeVisible();
  await expect(page.getByRole('status')).toHaveText(authMessages.codeSent);
  await expect(verifyEmail.resendButton).toBeDisabled();
  await expect(verifyEmail.code).toBeFocused();

  const code = readCode((await waitForMails(email))[0]);
  await page.keyboard.type(code);
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL('/onboarding/profile');

  // The old address no longer logs in; the new one does.
  await page.context().clearCookies();
  const login = new LoginPage(page);
  await login.open();
  await login.logIn(user.email, PASSWORD);
  await expect(login.alert).toBeVisible();
  await login.logIn(email, PASSWORD);
  await expect(page).toHaveURL('/onboarding/profile');
});

test('Cancel goes back without a change', async ({ page, addUser }) => {
  const user = await openPage(page, addUser);
  await changeEmail.email.fill('other@example.test');
  await changeEmail.cancelLink.click();
  await expect(page).toHaveURL('/verify-email');
  await expect(page.getByText(user.email)).toBeVisible();
  await expect(page.getByRole('status')).toHaveCount(0);
});

test('the form and the API reject the same addresses with the same messages', async ({
  page,
  request,
  addUser,
}) => {
  const { email } = await openPage(page, addUser);
  const taken = await addUser(); // verified
  const login = await request.post('/api/auth/login', { data: { email, password: PASSWORD } });
  const { accessToken } = (await login.json()).data;
  for (const [value, message] of [
    ['', authMessages.email.required],
    ['asha', authMessages.email.invalid],
    [taken.email, authMessages.email.taken],
  ]) {
    await changeEmail.change(value);
    await expect(changeEmail.email).toHaveAccessibleDescription(message);
    await expect(page.getByText(message, { exact: true })).toBeVisible();
    const response = await request.patch('/api/account/email', {
      headers: { Authorization: `Bearer ${accessToken}` },
      data: { email: value },
    });
    expect(response.status()).toBe(422);
    expect((await response.json()).error.fields).toEqual({ email: [message] });
  }
  await expect(page).toHaveURL('/verify-email/change');
});

test('change email looks right at every size', async ({ page, addUser }) => {
  await openPage(page, addUser);
  // The address is different in every run.
  await changeEmail.email.fill('asha@example.test');
  for (const size of sizes(780)) await checkLook(page, 'change-email', size);
});
