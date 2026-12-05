import { authMessages, commonMessages, ERROR_CODES } from '@construction/shared';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { useLocation } from 'react-router';
import { AppRoutes } from '../../../../routes/AppRoutes.jsx';
import { renderWithProviders } from '../../../../test/renderWithProviders.jsx';
import { apiUrl, errorResponse, server } from '../../../../test/server.js';
import { makeSession } from '../../../../test/session.js';

const TOKEN = 'Abc_-123'.repeat(5).slice(0, 43).padEnd(43, 'x');
const { RESET_LINK_INVALID, VALIDATION_ERROR, TOO_MANY_REQUESTS } = ERROR_CODES;

function Address() {
  const { pathname, search } = useLocation();
  return <output aria-label="address">{`${pathname}${search}`}</output>;
}
const open = (path = `/reset-password?token=${TOKEN}`, preloadedState = undefined) =>
  renderWithProviders(
    <>
      <AppRoutes />
      <Address />
    </>,
    { path, preloadedState },
  );
const ok = () => HttpResponse.json({ success: true, data: null });
/** Answers the endpoint with answer, and keeps the bodies. */
const answer = (path, respond = ok) => {
  const bodies = [];
  server.use(
    http.post(apiUrl(`/auth/password/${path}`), async ({ request }) => {
      bodies.push(await request.json());
      return respond();
    }),
  );
  return bodies;
};
const password = () => screen.getByLabelText('New password');
const confirm = () => screen.getByLabelText('Confirm password');
const submit = () => userEvent.click(screen.getByRole('button', { name: 'Reset Password' }));
async function fill(first, second = first) {
  await screen.findByRole('heading', { name: 'Set a New Password' });
  if (first) await userEvent.type(password(), first);
  if (second) await userEvent.type(confirm(), second);
  await submit();
}

test('checks the link, removes the token from the address and sets the new password', async () => {
  const checks = answer('check-link');
  const resets = answer('reset');
  const { store } = open(undefined, { auth: makeSession() });
  expect(await screen.findByRole('heading', { name: 'Set a New Password' })).toBeInTheDocument();
  expect(checks).toEqual([{ token: TOKEN }]);
  expect(screen.getByRole('status', { name: 'address' })).toHaveTextContent(/^\/reset-password$/);

  await fill('tower2026');
  expect(await screen.findByRole('heading', { name: 'Password Changed' })).toBeInTheDocument();
  expect(resets).toEqual([{ token: TOKEN, password: 'tower2026', confirmPassword: 'tower2026' }]);
  expect(store.getState().auth.user).toBeNull(); // the server ended every session
  expect(screen.getByRole('link', { name: 'Sign In' })).toHaveAttribute('href', '/login');
  expect(checks).toHaveLength(1);
});

test.each([
  [
    'empty',
    '',
    '',
    { password: authMessages.password.required, confirm: authMessages.confirmPassword.required },
  ],
  ['too short', 'abc1', 'abc1', { password: authMessages.password.min }],
  ['without a number', 'abcdefgh', 'abcdefgh', { password: authMessages.password.letterAndNumber }],
  [
    'too long',
    `a1${'é'.repeat(36)}`,
    `a1${'é'.repeat(36)}`,
    { password: authMessages.password.max },
  ],
  ['not the same', 'tower2026', 'tower2027', { confirm: authMessages.confirmPassword.mismatch }],
])(
  '%s passwords show the shared messages and send nothing',
  async (_name, first, second, messages) => {
    answer('check-link');
    const resets = answer('reset');
    open();
    await fill(first, second);
    for (const [field, message] of Object.entries(messages)) {
      const input = field === 'password' ? password() : confirm();
      expect(input).toHaveAccessibleDescription(message);
      expect(screen.getByText(message)).toBeInTheDocument();
    }
    expect(resets).toEqual([]);
  },
);

test('shows field errors of the API below the field', async () => {
  answer('check-link');
  answer('reset', () =>
    errorResponse(VALIDATION_ERROR, { password: [authMessages.password.letterAndNumber] }),
  );
  open();
  await fill('tower2026');
  expect(await screen.findByText(authMessages.password.letterAndNumber)).toBeInTheDocument();
  expect(password()).toHaveAccessibleDescription(authMessages.password.letterAndNumber);
});

test('too many requests shows the message above the form', async () => {
  answer('check-link');
  answer('reset', () => errorResponse(TOO_MANY_REQUESTS));
  open();
  await fill('tower2026');
  expect(await screen.findByRole('alert')).toHaveTextContent(TOO_MANY_REQUESTS.message);
  expect(password()).toHaveValue('tower2026');
});

async function expectLinkInvalid() {
  expect(await screen.findByRole('heading', { name: 'Link Not Valid' })).toBeInTheDocument();
  expect(screen.getByText(RESET_LINK_INVALID.message)).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Request a New Link' })).toHaveAttribute(
    'href',
    '/forgot-password',
  );
}

test('an unknown, used or expired link offers a new one', async () => {
  answer('check-link', () => errorResponse(RESET_LINK_INVALID));
  open();
  await expectLinkInvalid();
});

test('a token in a wrong form offers a new link', async () => {
  answer('check-link', () =>
    errorResponse(VALIDATION_ERROR, { token: [RESET_LINK_INVALID.message] }),
  );
  open('/reset-password?token=short');
  await expectLinkInvalid();
});

test('without a token the page offers a new link and asks nothing', async () => {
  const checks = answer('check-link');
  open('/reset-password');
  await expectLinkInvalid();
  expect(checks).toEqual([]);
});

test('a link that stops working before the reset offers a new one', async () => {
  answer('check-link');
  answer('reset', () => errorResponse(RESET_LINK_INVALID));
  open();
  await fill('tower2026');
  await expectLinkInvalid();
});

test('without a connection the check can be tried again', async () => {
  const checks = answer('check-link', () => HttpResponse.error());
  open();
  expect(await screen.findByRole('alert')).toHaveTextContent(commonMessages.networkError);
  answer('check-link');
  await userEvent.click(screen.getByRole('button', { name: 'Try Again' }));
  expect(await screen.findByRole('heading', { name: 'Set a New Password' })).toBeInTheDocument();
  expect(checks).toEqual([{ token: TOKEN }]);
});
