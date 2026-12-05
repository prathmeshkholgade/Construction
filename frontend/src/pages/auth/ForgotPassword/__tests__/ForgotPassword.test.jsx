import { authMessages, commonMessages, ERROR_CODES } from '@construction/shared';
import { act, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { AppRoutes } from '../../../../routes/AppRoutes.jsx';
import { renderWithProviders } from '../../../../test/renderWithProviders.jsx';
import { apiUrl, errorResponse, server } from '../../../../test/server.js';
import { makeSession } from '../../../../test/session.js';

const open = (preloadedState) =>
  renderWithProviders(<AppRoutes />, { path: '/forgot-password', preloadedState });
const email = () => screen.getByLabelText('Work email');
const send = () => userEvent.click(screen.getByRole('button', { name: 'Send Reset Link' }));
const resendButton = () => screen.getByRole('button', { name: /^Resend/ });
const ok = () => HttpResponse.json({ success: true, data: null });
/** Answers every request with answer, and keeps the bodies. */
const answerForgot = (answer = ok) => {
  const bodies = [];
  server.use(
    http.post(apiUrl('/auth/password/forgot'), async ({ request }) => {
      bodies.push(await request.json());
      return answer();
    }),
  );
  return bodies;
};

afterEach(() => jest.useRealTimers());

test('sends the tidied email and shows the same "Check your email" for every address', async () => {
  const bodies = answerForgot();
  open();
  expect(email()).toHaveFocus();
  await userEvent.type(email(), '  Asha@Example.test ');
  await send();
  expect(await screen.findByRole('heading', { name: 'Check Your Email' })).toBeInTheDocument();
  expect(bodies).toEqual([{ email: 'asha@example.test' }]);
  expect(screen.getByText('asha@example.test')).toBeInTheDocument();
  expect(screen.getByText(/If an account exists for this email/)).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Back to Sign In' })).toHaveAttribute('href', '/login');
});

test.each([
  ['an empty email', '', authMessages.email.required],
  ['a wrong email', 'asha', authMessages.email.invalid],
])('%s shows the shared message and sends nothing', async (_name, value, message) => {
  const bodies = answerForgot();
  open();
  if (value) await userEvent.type(email(), value);
  await send();
  expect(await screen.findByText(message)).toBeInTheDocument();
  expect(email()).toHaveAccessibleDescription(message);
  expect(bodies).toEqual([]);
});

test('shows a field error of the API below the field', async () => {
  answerForgot(() =>
    errorResponse(ERROR_CODES.VALIDATION_ERROR, { email: [authMessages.email.invalid] }),
  );
  open();
  await userEvent.type(email(), 'asha@example.test');
  await send();
  expect(await screen.findByText(authMessages.email.invalid)).toBeInTheDocument();
  expect(email()).toHaveAccessibleDescription(authMessages.email.invalid);
});

test.each([
  [
    'too many requests',
    () => errorResponse(ERROR_CODES.TOO_MANY_REQUESTS),
    ERROR_CODES.TOO_MANY_REQUESTS.message,
  ],
  ['no connection', () => HttpResponse.error(), commonMessages.networkError],
])('%s shows the message above the form and keeps the email', async (_name, answer, message) => {
  answerForgot(answer);
  open();
  await userEvent.type(email(), 'asha@example.test');
  await send();
  expect(await screen.findByRole('alert')).toHaveTextContent(message);
  expect(email()).toHaveValue('asha@example.test');
});

test('a new link can be asked for after 60 seconds, and "Change" goes back to the form', async () => {
  jest.useFakeTimers({ now: 1_000_000, advanceTimers: true });
  const bodies = answerForgot();
  open();
  await userEvent.type(email(), 'asha@example.test');
  await send();
  expect(await screen.findByRole('heading', { name: 'Check Your Email' })).toBeInTheDocument();
  expect(resendButton()).toHaveTextContent(/^Resend in (1:00|0:59)$/);
  expect(resendButton()).toBeDisabled();
  act(() => jest.advanceTimersByTime(60_000));
  expect(resendButton()).toHaveTextContent('Resend Link');

  await userEvent.click(resendButton());
  expect(await screen.findByRole('status')).toHaveTextContent(
    'If an account exists for this email, a new link is on its way.',
  );
  expect(bodies).toEqual([{ email: 'asha@example.test' }, { email: 'asha@example.test' }]);
  expect(resendButton()).toBeDisabled();

  await userEvent.click(screen.getByRole('button', { name: 'Change' }));
  expect(email()).toHaveValue('asha@example.test');
});

test('a refused resend shows the message of the API', async () => {
  jest.useFakeTimers({ now: 1_000_000, advanceTimers: true });
  const answers = [ok, () => errorResponse(ERROR_CODES.TOO_MANY_REQUESTS)];
  answerForgot(() => answers.shift()());
  open();
  await userEvent.type(email(), 'asha@example.test');
  await send();
  await screen.findByRole('heading', { name: 'Check Your Email' });
  act(() => jest.advanceTimersByTime(60_000));
  await userEvent.click(resendButton());
  expect(await screen.findByRole('alert')).toHaveTextContent(ERROR_CODES.TOO_MANY_REQUESTS.message);
});

test('a logged-in user does not see this page', () => {
  open({ auth: makeSession() });
  expect(screen.getByRole('heading', { name: 'Projects' })).toBeInTheDocument();
});
