import { authMessages, commonMessages, ERROR_CODES, ONBOARDING_STEPS } from '@construction/shared';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { App } from '../../../../app/App.jsx';
import { AppRoutes } from '../../../../routes/AppRoutes.jsx';
import { renderWithProviders } from '../../../../test/renderWithProviders.jsx';
import { apiUrl, errorResponse, server } from '../../../../test/server.js';
import { makeSession } from '../../../../test/session.js';

const { VALIDATION_ERROR, EMAIL_ALREADY_VERIFIED, TOO_MANY_REQUESTS } = ERROR_CODES;
const NEW_EMAIL = 'asha.rao@example.test';
const makeUnverified = (changes) =>
  makeSession({ nextStep: ONBOARDING_STEPS.verifyEmail, organization: null, ...changes });
const open = (changes) =>
  renderWithProviders(<AppRoutes />, {
    path: '/verify-email/change',
    preloadedState: { auth: makeUnverified({ resendAt: Date.now(), ...changes }) },
  });
const field = () => screen.getByRole('textbox', { name: 'New work email' });
const submit = () => userEvent.click(screen.getByRole('button', { name: 'Send code' }));
const answer = (respond) => server.use(http.patch(apiUrl('/account/email'), respond));
const ok = (data) => HttpResponse.json({ success: true, data });
const typeEmail = async (email) => {
  await userEvent.clear(field());
  if (email) await userEvent.type(field(), email);
};

test('the new address is saved, and the verify page shows it with "code sent"', async () => {
  let body;
  answer(async ({ request }) => {
    body = await request.json();
    return ok(
      makeUnverified({
        accessToken: 'new',
        user: { ...makeSession().user, email: NEW_EMAIL },
        resendInSeconds: 60,
      }),
    );
  });
  const { store } = open();
  expect(screen.getByRole('heading', { name: 'Change Your Email' })).toBeInTheDocument();
  expect(field()).toHaveValue('asha@example.test');
  expect(field()).toHaveFocus();
  await typeEmail(NEW_EMAIL);
  await userEvent.keyboard('{Enter}');
  expect(await screen.findByRole('heading', { name: 'Verify Your Email' })).toBeInTheDocument();
  expect(body).toEqual({ email: NEW_EMAIL });
  expect(screen.getByText(NEW_EMAIL)).toBeInTheDocument();
  expect(screen.getByRole('status')).toHaveTextContent(authMessages.codeSent);
  expect(screen.getByRole('button', { name: /^Resend in (1:00|0:59)$/ })).toBeDisabled();
  expect(store.getState().auth).toMatchObject({ accessToken: 'new', user: { email: NEW_EMAIL } });
});

test('Cancel goes back to the verify page without a change', async () => {
  let called = false;
  answer(() => {
    called = true;
    return ok(makeUnverified());
  });
  open();
  await typeEmail(NEW_EMAIL);
  await userEvent.click(screen.getByRole('link', { name: 'Cancel' }));
  expect(screen.getByRole('heading', { name: 'Verify Your Email' })).toBeInTheDocument();
  expect(screen.getByText('asha@example.test')).toBeInTheDocument();
  expect(screen.queryByRole('status')).not.toBeInTheDocument();
  expect(called).toBe(false);
});

test.each([
  ['an empty email', '', authMessages.email.required],
  ['an invalid email', 'asha', authMessages.email.invalid],
])('%s shows the shared message and sends nothing', async (_name, email, message) => {
  let called = false;
  answer(() => {
    called = true;
    return ok(makeUnverified());
  });
  open();
  await typeEmail(email);
  await submit();
  expect(field()).toHaveAccessibleDescription(message);
  expect(field()).toBeInvalid();
  expect(screen.getByText(message)).toBeInTheDocument();
  expect(called).toBe(false);
});

test('a taken email shows the message of the API under the field', async () => {
  answer(() => errorResponse(VALIDATION_ERROR, { email: [authMessages.email.taken] }));
  open();
  await typeEmail(NEW_EMAIL);
  await submit();
  expect(await screen.findByText(authMessages.email.taken)).toBeInTheDocument();
  expect(field()).toHaveAccessibleDescription(authMessages.email.taken);
  expect(field()).toHaveFocus();
  expect(screen.getAllByRole('alert')).toHaveLength(1); // the one under the field
});

test('a refusal because of the code limits shows the message of the API', async () => {
  answer(() => errorResponse({ ...TOO_MANY_REQUESTS, message: authMessages.waitForCode }));
  open();
  await typeEmail(NEW_EMAIL);
  await submit();
  expect(await screen.findByRole('alert')).toHaveTextContent(authMessages.waitForCode);
  expect(field()).toHaveValue(NEW_EMAIL);
});

test('without a connection the address stays', async () => {
  answer(() => HttpResponse.error());
  open();
  await typeEmail(NEW_EMAIL);
  await submit();
  expect(await screen.findByRole('alert')).toHaveTextContent(commonMessages.networkError);
  expect(field()).toHaveValue(NEW_EMAIL);
});

test('moves on when the email was verified in another tab', async () => {
  const sessions = [
    makeUnverified({ resendInSeconds: 0 }),
    makeSession({ nextStep: ONBOARDING_STEPS.profile }),
  ];
  server.use(http.post(apiUrl('/auth/refresh'), () => ok(sessions.shift())));
  answer(() => errorResponse(EMAIL_ALREADY_VERIFIED));
  renderWithProviders(<App />, { path: '/verify-email/change' });
  await screen.findByRole('textbox', { name: 'New work email' });
  await typeEmail(NEW_EMAIL);
  await submit();
  expect(await screen.findByRole('heading', { name: 'Complete Your Profile' })).toBeInTheDocument();
});

test('"X" asks before it logs out', async () => {
  open();
  await userEvent.click(screen.getByRole('button', { name: 'Log out' }));
  expect(screen.getByRole('dialog', { name: 'Log out?' })).toBeInTheDocument();
});

test('a verified user does not see this page', () => {
  open({ nextStep: null });
  expect(screen.getByRole('heading', { name: 'Projects' })).toBeInTheDocument();
});
