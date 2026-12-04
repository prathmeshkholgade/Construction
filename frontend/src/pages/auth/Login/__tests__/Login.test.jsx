import { authMessages, commonMessages, ERROR_CODES } from '@construction/shared';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { delay, http, HttpResponse } from 'msw';
import { AppRoutes } from '../../../../routes/AppRoutes.jsx';
import { renderWithProviders } from '../../../../test/renderWithProviders.jsx';
import { apiUrl, errorResponse, server } from '../../../../test/server.js';
import { makeSession } from '../../../../test/session.js';

const openLogin = () => renderWithProviders(<AppRoutes />, { path: '/login' });
const email = () => screen.getByLabelText('Work email');
const password = () => screen.getByLabelText('Password');
const signIn = () => screen.getByRole('button', { name: 'Sign In' });
const answerLogin = (answer) => server.use(http.post(apiUrl('/auth/login'), answer));

async function fillAndSubmit() {
  await userEvent.type(email(), '  Asha@Example.test ');
  await userEvent.type(password(), 'building1');
  await userEvent.click(signIn());
}

test('logs in with the tidied values, keeps the session in memory and opens the next page', async () => {
  let body;
  answerLogin(async ({ request }) => {
    body = await request.json();
    return HttpResponse.json({ success: true, data: makeSession() });
  });
  const { store } = openLogin();
  await userEvent.click(screen.getByLabelText('Remember this device'));
  await fillAndSubmit();

  expect(await screen.findByRole('heading', { name: 'Projects' })).toBeInTheDocument();
  expect(body).toEqual({ email: 'asha@example.test', password: 'building1', rememberDevice: true });
  expect(store.getState().auth).toMatchObject(makeSession());
  expect(localStorage).toHaveLength(0);
  expect(sessionStorage).toHaveLength(0);
});

test('shows the shared messages and sends nothing for an empty form', async () => {
  openLogin();
  await userEvent.click(signIn());
  expect(await screen.findByText(authMessages.password.required)).toBeInTheDocument();
  expect(email()).toHaveAccessibleDescription(authMessages.email.required);
  expect(password()).toHaveAccessibleDescription(authMessages.password.required);
  expect(email()).toHaveFocus();
});

test('shows the shared message for a wrong email', async () => {
  openLogin();
  await userEvent.type(email(), 'asha');
  await userEvent.click(signIn());
  expect(await screen.findByText(authMessages.email.invalid)).toBeInTheDocument();
});

test('shows field errors of the API below the field', async () => {
  answerLogin(() =>
    errorResponse(ERROR_CODES.VALIDATION_ERROR, { email: [authMessages.email.invalid] }),
  );
  openLogin();
  await fillAndSubmit();
  expect(await screen.findByText(authMessages.email.invalid)).toBeInTheDocument();
  expect(email()).toHaveAccessibleDescription(authMessages.email.invalid);
});

test.each(['INVALID_CREDENTIALS', 'ACCOUNT_BLOCKED', 'TOO_MANY_REQUESTS'])(
  'shows the message of %s above the form and keeps what was typed',
  async (code) => {
    answerLogin(() => errorResponse(ERROR_CODES[code]));
    openLogin();
    await fillAndSubmit();
    expect(await screen.findByRole('alert')).toHaveTextContent(ERROR_CODES[code].message);
    expect(password()).toHaveValue('building1');
    expect(signIn()).toBeEnabled();
  },
);

test('shows the network message, and removes it on the next try', async () => {
  answerLogin(() => HttpResponse.error());
  openLogin();
  await fillAndSubmit();
  expect(await screen.findByRole('alert')).toHaveTextContent(commonMessages.networkError);

  answerLogin(async () => {
    await delay(50);
    return HttpResponse.json({ success: true, data: makeSession() });
  });
  await userEvent.click(signIn());
  expect(signIn()).toBeDisabled();
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  expect(await screen.findByRole('heading', { name: 'Projects' })).toBeInTheDocument();
});

test.each(['Google', 'Apple'])('the %s button says that it is not available yet', async (name) => {
  openLogin();
  expect(screen.queryByText(authMessages.socialNotAvailable)).not.toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: `Continue With ${name}` }));
  expect(screen.getByRole('status')).toHaveTextContent(authMessages.socialNotAvailable);
});

test('links to sign up and forgot password', () => {
  openLogin();
  expect(screen.getByRole('link', { name: 'Sign Up' })).toHaveAttribute('href', '/signup');
  expect(screen.getByRole('link', { name: 'Forgot Password?' })).toHaveAttribute(
    'href',
    '/forgot-password',
  );
});
