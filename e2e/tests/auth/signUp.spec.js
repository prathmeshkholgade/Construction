import { authMessages } from '@construction/shared';
import { waitForMails } from '../../../backend/src/test/mail.js';
import { checkLook, sizes } from '../../fixtures/checkLook.js';
import { expect, PASSWORD, test } from '../../fixtures/test.js';
import { SignUpPage } from '../../pages/auth/SignUp.page.js';

const makeForm = (email) => ({
  fullName: 'Asha Devi Rao',
  email,
  phoneNumber: '98765 43210',
  password: PASSWORD,
  confirmPassword: PASSWORD,
});
let signUp;
test.beforeEach(async ({ page }) => {
  signUp = new SignUpPage(page);
  await signUp.open();
});

test('sign up leads to verify email, sends a code and survives a reload', async ({
  page,
  users,
}) => {
  const email = users.email();
  await signUp.signUp(makeForm(email));
  await expect(page).toHaveURL('/verify-email');
  const [mail] = await waitForMails(email);
  expect(mail.subject).toBe('Your Real Construction verification code');
  await page.reload();
  await expect(page).toHaveURL('/verify-email');
});

test('an address that is taken is shown below the email', async ({ page, addUser }) => {
  const { email } = await addUser();
  await signUp.signUp(makeForm(email));
  await expect(signUp.fields.email).toHaveAccessibleDescription(authMessages.email.taken);
  await expect(page).toHaveURL('/signup');
});

test('the form and the API reject the same input with the same messages', async ({
  page,
  request,
}) => {
  const { fullName, email, phoneNumber, password, confirmPassword } = authMessages;
  const empty = { fullName: '', email: '', phoneNumber: '', password: '', confirmPassword: '' };
  const cases = [
    [
      empty,
      {
        fullName: fullName.required,
        email: email.required,
        phoneNumber: phoneNumber.required,
        password: password.required,
        confirmPassword: confirmPassword.required,
      },
    ],
    [
      {
        fullName: 'a'.repeat(101),
        email: 'asha',
        phoneNumber: '123',
        password: 'abc1',
        confirmPassword: 'abc2',
      },
      {
        fullName: fullName.max,
        email: email.invalid,
        phoneNumber: phoneNumber.invalid,
        password: password.min,
        confirmPassword: confirmPassword.mismatch,
      },
    ],
    [
      { ...makeForm('a@b.test'), password: 'abcdefgh', confirmPassword: 'abcdefgh' },
      { password: password.letterAndNumber },
    ],
    [
      {
        ...makeForm('a@b.test'),
        password: `a1${'é'.repeat(36)}`,
        confirmPassword: `a1${'é'.repeat(36)}`,
      },
      { password: password.max },
    ],
  ];
  for (const [values, messages] of cases) {
    await signUp.signUp(values);
    for (const [field, message] of Object.entries(messages)) {
      await expect(signUp.fields[field]).toHaveAccessibleDescription(message);
      await expect(page.getByText(message, { exact: true })).toBeVisible();
    }
    const response = await request.post('/api/auth/signup', {
      data: { ...values, phoneCountry: 'IN' },
    });
    expect(response.status()).toBe(422);
    const { error } = await response.json();
    expect(error.fields).toEqual(
      Object.fromEntries(Object.entries(messages).map(([field, message]) => [field, [message]])),
    );
  }
});

for (const size of sizes(830)) {
  test(`sign up looks right at ${size.join('x')}`, async ({ page }) => {
    // The form is 729 px high, and higher in one column.
    await checkLook(page, 'sign-up', size, { canScroll: size[1] === 720 || size[0] === 375 });
  });
}
