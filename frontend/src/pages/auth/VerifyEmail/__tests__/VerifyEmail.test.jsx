import { authMessages, commonMessages, ERROR_CODES, ONBOARDING_STEPS } from '@construction/shared';
import { act, fireEvent, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { App } from '../../../../app/App.jsx';
import { AppRoutes } from '../../../../routes/AppRoutes.jsx';
import { renderWithProviders } from '../../../../test/renderWithProviders.jsx';
import { apiUrl, errorResponse, server } from '../../../../test/server.js';
import { makeSession } from '../../../../test/session.js';

const { VALIDATION_ERROR, EMAIL_ALREADY_VERIFIED, TOO_MANY_REQUESTS } = ERROR_CODES;
const makeUnverified = (changes) =>
  makeSession({ nextStep: ONBOARDING_STEPS.verifyEmail, ...changes });
const open = (changes) =>
  renderWithProviders(<AppRoutes />, {
    path: '/verify-email',
    preloadedState: { auth: makeUnverified(changes) },
  });
const field = () => screen.getByRole('textbox', { name: 'Enter 6-digit verification code' });
const submit = () => userEvent.click(screen.getByRole('button', { name: 'Verify & Continue' }));
const resendButton = () => screen.getByRole('button', { name: /^Resend/ });
const answer = (path, respond) => server.use(http.post(apiUrl(`/account/email/${path}`), respond));
const ok = (data) => HttpResponse.json({ success: true, data });

afterEach(() => jest.useRealTimers());

test('the right code leads to the next step', async () => {
  let body;
  answer('verify', async ({ request }) => {
    body = await request.json();
    return ok(makeSession({ accessToken: 'new', nextStep: ONBOARDING_STEPS.profile }));
  });
  const { store } = open({ resendAt: Date.now() });
  expect(screen.getByText('asha@example.test')).toBeInTheDocument();
  expect(field()).toHaveFocus();
  await userEvent.keyboard('012345');
  await userEvent.keyboard('{Enter}');
  expect(await screen.findByRole('heading', { name: 'Complete Your Profile' })).toBeInTheDocument();
  expect(body).toEqual({ code: '012345' });
  expect(store.getState().auth).toMatchObject({ accessToken: 'new', resendAt: null });
});

test.each([
  ['an empty code', '', authMessages.code.required],
  ['5 digits', '12345', authMessages.code.invalid],
  ['letters', 'abcdef', authMessages.code.invalid],
])('%s shows the shared message and sends nothing', async (_name, code, message) => {
  open();
  if (code) await userEvent.type(field(), code);
  await submit();
  expect(field()).toHaveAccessibleDescription(message);
  expect(field()).toBeInvalid();
});

test.each(['wrong', 'expired', 'noAttemptsLeft'])(
  'a code that is refused as "%s" is emptied and shows the message of the API',
  async (problem) => {
    answer('verify', () => errorResponse(VALIDATION_ERROR, { code: [authMessages.code[problem]] }));
    open();
    await userEvent.type(field(), '999999');
    await submit();
    expect(await screen.findByText(authMessages.code[problem])).toBeInTheDocument();
    expect(field()).toHaveAccessibleDescription(authMessages.code[problem]);
    expect(field()).toHaveValue('');
    expect(field()).toHaveFocus();
  },
);

test('without a connection the code stays', async () => {
  answer('verify', () => HttpResponse.error());
  open();
  await userEvent.type(field(), '012345');
  await submit();
  expect(await screen.findByRole('alert')).toHaveTextContent(commonMessages.networkError);
  expect(field()).toHaveValue('012345');
});

test('a new code can be requested after the countdown', async () => {
  jest.useFakeTimers({ now: 1_000_000 });
  open({ resendAt: 1_065_000 });
  expect(resendButton()).toHaveTextContent('Resend in 1:05');
  expect(resendButton()).toBeDisabled();
  act(() => jest.advanceTimersByTime(64_000));
  expect(resendButton()).toHaveTextContent('Resend in 0:01');
  act(() => jest.advanceTimersByTime(1000));
  expect(resendButton()).toHaveTextContent('Resend Code');
  expect(resendButton()).toBeEnabled();
});

test('resending says so, starts the countdown again and empties the code', async () => {
  answer('resend', () => ok({ resendInSeconds: 60 }));
  open({ resendAt: Date.now() - 1000 });
  await userEvent.type(field(), '123');
  await userEvent.click(resendButton());
  expect(await screen.findByRole('status')).toHaveTextContent(authMessages.codeSent);
  expect(resendButton()).toHaveTextContent(/^Resend in (1:00|0:59)$/);
  expect(field()).toHaveValue('');
  expect(field()).toHaveFocus();
});

test('a refused resend shows the message of the API', async () => {
  answer('resend', () =>
    errorResponse({ ...TOO_MANY_REQUESTS, message: authMessages.tooManyCodes }),
  );
  open();
  await userEvent.click(resendButton());
  expect(await screen.findByRole('alert')).toHaveTextContent(authMessages.tooManyCodes);
  expect(resendButton()).toBeEnabled();
});

test.each(['verify', 'resend'])(
  '%s moves on when the email was verified in another tab',
  async (path) => {
    const sessions = [
      makeUnverified({ resendInSeconds: 0 }),
      makeSession({ nextStep: ONBOARDING_STEPS.profile }),
    ];
    server.use(http.post(apiUrl('/auth/refresh'), () => ok(sessions.shift())));
    answer(path, () => errorResponse(EMAIL_ALREADY_VERIFIED));
    renderWithProviders(<App />, { path: '/verify-email' });
    await userEvent.type(
      await screen.findByRole('textbox', { name: 'Enter 6-digit verification code' }),
      '012345',
    );
    if (path === 'verify') await submit();
    else await userEvent.click(resendButton());
    expect(
      await screen.findByRole('heading', { name: 'Complete Your Profile' }),
    ).toBeInTheDocument();
  },
);

test('"Change" opens the page to correct the address', async () => {
  open();
  const link = screen.getByRole('link', { name: 'Change' });
  expect(link).toHaveAttribute('href', '/verify-email/change');
  await userEvent.click(link);
  expect(screen.getByRole('heading', { name: 'Change Your Email' })).toBeInTheDocument();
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

describe('the six boxes', () => {
  const boxes = () =>
    [...field().previousElementSibling.children].map((box) => box.textContent).join('|');

  test('fill while typing, and backspace goes back', async () => {
    open();
    await userEvent.keyboard('123');
    expect(boxes()).toBe('1|2|3|||');
    await userEvent.keyboard('{Backspace}{Backspace}9');
    expect(boxes()).toBe('1|9||||');
    await userEvent.keyboard('345678');
    expect(boxes()).toBe('1|9|3|4|5|6');
  });

  test.each(['012345', ' 012 345\n', '012-345'])('are filled by pasting %j', async (text) => {
    open();
    await userEvent.click(field());
    await userEvent.paste(text);
    expect(field()).toHaveValue('012345');
    expect(boxes()).toBe('0|1|2|3|4|5');
  });

  test('a click in the middle continues at the end', () => {
    open();
    fireEvent.change(field(), { target: { value: '1234' } });
    field().setSelectionRange(1, 1);
    fireEvent.select(field());
    expect(field().selectionStart).toBe(4);
  });
});
