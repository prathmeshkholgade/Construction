import { authMessages, ERROR_CODES, ONBOARDING_STEPS } from '@construction/shared';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { AppRoutes } from '../../../../routes/AppRoutes.jsx';
import { renderWithProviders } from '../../../../test/renderWithProviders.jsx';
import { apiUrl, errorResponse, server } from '../../../../test/server.js';
import { makeSession } from '../../../../test/session.js';

const open = () => renderWithProviders(<AppRoutes />, { path: '/signup' });
const field = (name) => screen.getByLabelText(name);
const submit = () => userEvent.click(screen.getByRole('button', { name: 'Sign Up' }));
const answerSignUp = (answer) => server.use(http.post(apiUrl('/auth/signup'), answer));

async function fill({ password = 'building1', confirmPassword = password } = {}) {
  await userEvent.type(field('Full name'), 'Asha Rao');
  await userEvent.type(field('Work email'), 'Asha@Example.test');
  await userEvent.type(field('Phone number'), '98765 43210');
  await userEvent.type(field('Password'), password);
  await userEvent.type(field('Confirm password'), confirmPassword);
}

test('signs up with the tidied values and opens the verify email page', async () => {
  let body;
  const session = makeSession({ nextStep: ONBOARDING_STEPS.verifyEmail });
  answerSignUp(async ({ request }) => {
    body = await request.json();
    return HttpResponse.json(
      { success: true, data: { ...session, resendInSeconds: 60 } },
      { status: 201 },
    );
  });
  const { store } = open();
  await fill();
  await submit();
  expect(await screen.findByRole('heading', { name: 'Verify Your Email' })).toBeInTheDocument();
  expect(body).toEqual({
    fullName: 'Asha Rao',
    email: 'asha@example.test',
    phoneCountry: 'IN',
    phoneNumber: '9876543210',
    password: 'building1',
    confirmPassword: 'building1',
  });
  expect(store.getState().auth).toMatchObject(session);
});

test('an empty form shows the shared message of every field', async () => {
  open();
  await submit();
  for (const [name, message] of [
    ['Full name', authMessages.fullName.required],
    ['Work email', authMessages.email.required],
    ['Phone number', authMessages.phoneNumber.required],
    ['Password', authMessages.password.required],
    ['Confirm password', authMessages.confirmPassword.required],
  ]) {
    expect(field(name)).toHaveAccessibleDescription(message);
  }
});

test('correcting the password also clears the message of its repetition', async () => {
  open();
  await fill({ password: 'building1', confirmPassword: 'building12' });
  await submit();
  expect(field('Confirm password')).toHaveAccessibleDescription(
    authMessages.confirmPassword.mismatch,
  );
  await userEvent.type(field('Password'), '2');
  expect(field('Confirm password')).toBeValid();
});

test('an address that is taken is shown below the email', async () => {
  answerSignUp(() =>
    errorResponse(ERROR_CODES.VALIDATION_ERROR, { email: [authMessages.email.taken] }),
  );
  open();
  await fill();
  await submit();
  expect(await screen.findByText(authMessages.email.taken)).toBeInTheDocument();
  expect(field('Work email')).toHaveAccessibleDescription(authMessages.email.taken);
  expect(field('Work email')).toHaveFocus();
});

test('too many codes are shown above the form', async () => {
  answerSignUp(() =>
    errorResponse({ ...ERROR_CODES.TOO_MANY_REQUESTS, message: authMessages.waitForCode }),
  );
  open();
  await fill();
  await submit();
  expect(await screen.findByRole('alert')).toHaveTextContent(authMessages.waitForCode);
});

test('Google and Apple are not available yet, and there is a link to log in', async () => {
  open();
  await userEvent.click(screen.getByRole('button', { name: 'Continue With Google' }));
  expect(screen.getByRole('status')).toHaveTextContent(authMessages.socialNotAvailable);
  expect(screen.getByRole('link', { name: 'Sign In' })).toHaveAttribute('href', '/login');
});
