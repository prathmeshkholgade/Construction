import { ERROR_CODES } from '@construction/shared';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { AppRoutes } from '../../../../routes/AppRoutes.jsx';
import { renderWithProviders } from '../../../../test/renderWithProviders.jsx';
import { apiUrl, errorResponse, server } from '../../../../test/server.js';
import { makeSession } from '../../../../test/session.js';

const PATH = '/onboarding/ready';
const ORGANIZATION = {
  id: 124,
  publicId: 'ORG-000124',
  name: 'Acme Technologies Inc.',
  type: 'sole_proprietorship',
  status: 'active',
  businessEmail: 'contact@acme.test',
  ownerName: 'Shivam Gawali',
  logoPath: null,
  role: 'Super Administrator',
  createdAt: '2026-11-16T10:30:00.000Z',
};
function answerCurrent(respond = () => HttpResponse.json({ success: true, data: ORGANIZATION })) {
  const calls = { count: 0 };
  server.use(
    http.get(apiUrl('/organizations/current'), () => {
      calls.count += 1;
      return respond();
    }),
  );
  return calls;
}
const open = (session = makeSession()) =>
  renderWithProviders(<AppRoutes />, {
    path: PATH,
    preloadedState: { auth: session },
    withInterceptors: true,
  });
const detail = (label) => screen.getByText(label, { selector: 'dt' }).nextElementSibling;

test('shows the real organization, without the badge and tile that are not built', async () => {
  answerCurrent();
  open();
  expect(screen.getByRole('heading', { name: 'Your Organization Is Ready!' })).toBeInTheDocument();
  expect(screen.getByRole('status')).toHaveTextContent('Loading your organization…');

  expect(
    await screen.findByRole('heading', { name: 'Acme Technologies Inc.' }),
  ).toBeInTheDocument();
  expect(screen.getByText('active')).toBeInTheDocument();
  expect(screen.getByText('ORG-000124')).toBeInTheDocument();
  expect(screen.getByText('AT')).toBeInTheDocument();
  expect(detail('Organization type')).toHaveTextContent('Sole Proprietorship');
  expect(detail('Organization owner')).toHaveTextContent('Shivam Gawali');
  expect(detail('Business email')).toHaveTextContent('contact@acme.test');
  expect(detail('Created date')).toHaveTextContent('16 November 2026');
  expect(detail('Your role')).toHaveTextContent('Super Administrator');
  expect(screen.queryByText(/Verified Enterprise/)).not.toBeInTheDocument();
  expect(screen.queryByText(/Cloud region/i)).not.toBeInTheDocument();
  expect(
    screen.getByText('You can create your first project now or come back to it later.'),
  ).toBeInTheDocument();
});

test('copy puts the ID on the clipboard and says so in a live region', async () => {
  answerCurrent();
  const user = userEvent.setup();
  open();
  const button = await screen.findByRole('button', { name: 'Copy organization ID' });
  const writeText = jest.spyOn(navigator.clipboard, 'writeText');
  await user.click(button);
  expect(writeText).toHaveBeenCalledWith('ORG-000124');
  expect(screen.getByRole('status')).toHaveTextContent('Organization ID copied');
});

test('a clipboard that refuses is reported', async () => {
  answerCurrent();
  const user = userEvent.setup();
  open();
  const button = await screen.findByRole('button', { name: 'Copy organization ID' });
  jest.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(new Error('denied'));
  await user.click(button);
  expect(screen.getByRole('status')).toHaveTextContent('Could not copy the organization ID');
});

test.each([
  ['Create Project', 'Create Project'],
  ['Back to home', 'Projects'],
])('"%s" opens its page', async (link, heading) => {
  answerCurrent();
  open();
  await userEvent.click(await screen.findByRole('link', { name: link }));
  expect(screen.getByRole('heading', { name: heading })).toBeInTheDocument();
});

test('"Could not load" with "Try again"', async () => {
  let fail = true;
  const calls = answerCurrent(() =>
    fail
      ? errorResponse(ERROR_CODES.INTERNAL_ERROR)
      : HttpResponse.json({ success: true, data: ORGANIZATION }),
  );
  open();
  const alert = await screen.findByRole('alert');
  expect(alert).toHaveTextContent(`Could not load. ${ERROR_CODES.INTERNAL_ERROR.message}`);
  fail = false;
  await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
  expect(
    await screen.findByRole('heading', { name: 'Acme Technologies Inc.' }),
  ).toBeInTheDocument();
  expect(calls.count).toBe(2);
});

test('a suspended organization shows the suspended screen instead of the page', async () => {
  answerCurrent(() => errorResponse(ERROR_CODES.ORGANIZATION_SUSPENDED));
  const { store } = open();
  const screenTitle = await screen.findByRole('heading', { name: 'Organization suspended' });
  const card = screenTitle.closest('section');
  expect(within(card).getByText(ERROR_CODES.ORGANIZATION_SUSPENDED.message)).toBeInTheDocument();
  expect(screen.queryByText('Your Organization Is Ready!')).not.toBeInTheDocument();
  expect(store.getState().auth.organizationSuspended).toBe(true);
});

test('a user without an organization is sent to the organization step', () => {
  open(makeSession({ nextStep: 'organization', organization: null }));
  expect(screen.getByRole('heading', { name: 'Create Your Organization' })).toBeInTheDocument();
});
