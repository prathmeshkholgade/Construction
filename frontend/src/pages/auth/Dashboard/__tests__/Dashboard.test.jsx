import { commonMessages, ERROR_CODES } from '@construction/shared';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { AppRoutes } from '../../../../routes/AppRoutes.jsx';
import { renderWithProviders } from '../../../../test/renderWithProviders.jsx';
import { apiUrl, errorResponse, server } from '../../../../test/server.js';
import { makeSession } from '../../../../test/session.js';

const { FORBIDDEN, INTERNAL_ERROR, NOT_FOUND, ORGANIZATION_SUSPENDED, VALIDATION_ERROR } =
  ERROR_CODES;
const PROJECT = {
  id: 7,
  code: 'PRJ-007',
  name: 'Skyline Residency',
  type: 'residential',
  location: 'Pune',
  value: '1500000.00',
  currency: 'INR',
  startDate: '2026-12-01',
  expectedCompletionDate: null,
  description: null,
  status: 'planning',
  progressPercent: 0,
  createdAt: '2026-12-05T10:00:00.000Z',
};
const ORGANIZATION = {
  id: 1,
  publicId: 'ORG-000001',
  name: 'Example Builders',
  logoPath: null,
  role: 'Super Administrator',
};

/** Answers GET /projects/:id; respond gets the ID as written in the address. */
function answerProject(respond = () => HttpResponse.json({ success: true, data: PROJECT })) {
  const asked = [];
  server.use(
    http.get(apiUrl('/projects/:id'), ({ params }) => {
      asked.push(params.id);
      return respond(params.id);
    }),
  );
  return asked;
}
const open = (path = '/projects/7/dashboard', { user, ...options } = {}) =>
  renderWithProviders(<AppRoutes />, {
    path,
    preloadedState: {
      auth: makeSession({
        organization: ORGANIZATION,
        permissions: ['projects.view'],
        ...(user && { user: { ...makeSession().user, ...user } }),
      }),
    },
    ...options,
  });
const header = () => screen.getByRole('banner');
const sidebar = () => screen.getAllByRole('navigation', { name: 'Main' })[0].parentElement;

test('shows the real project, user and role; Dashboard, Project and Project Structure are links', async () => {
  const asked = answerProject();
  open();
  expect(screen.getByRole('status')).toHaveTextContent('Loading project…');

  expect(await screen.findByRole('heading', { level: 1, name: 'Skyline Residency' })).toBeVisible();
  expect(within(header()).getByText('PRJ-007')).toBeInTheDocument();
  expect(within(header()).getByText('Asha Rao')).toBeInTheDocument();
  expect(within(header()).getByText('Super Administrator')).toBeInTheDocument();
  expect(within(header()).getByText('AR')).toBeInTheDocument();
  expect(asked).toEqual(['7']);

  const nav = screen.getByRole('navigation', { name: 'Main' });
  expect(
    within(nav)
      .getAllByRole('link')
      .map((link) => link.getAttribute('href')),
  ).toEqual(['/projects/7/dashboard', '/projects/7', '/projects/7/structure']);
  expect(within(nav).getByRole('link', { name: 'Dashboard' })).toHaveAttribute(
    'aria-current',
    'page',
  );
  expect(within(nav).getByRole('link', { name: 'Project' })).not.toHaveAttribute('aria-current');
  expect(within(nav).getByText('Daily Site Reports')).toBeInTheDocument();
  expect(within(sidebar()).getByText('Asha Rao')).toBeInTheDocument();
  expect(screen.getByRole('searchbox', { name: 'Search' })).toBeDisabled();
  // The example content of Figma.
  expect(screen.getByRole('heading', { name: 'Start With Project Structure' })).toBeVisible();
  expect(screen.getByRole('list', { name: 'Setup stages' }).children).toHaveLength(4);
});

test('the photo replaces the initials', async () => {
  answerProject();
  server.use(
    http.get(apiUrl('/account/photo'), () =>
      HttpResponse.arrayBuffer(new ArrayBuffer(4), { headers: { 'Content-Type': 'image/png' } }),
    ),
  );
  URL.createObjectURL = jest.fn(() => 'blob:photo');
  URL.revokeObjectURL = jest.fn();
  const { container } = open(undefined, { user: { photoPath: '/account/photo?v=a.png' } });
  await screen.findByRole('heading', { level: 1, name: 'Skyline Residency' });
  await waitFor(() => expect(container.querySelectorAll('img[src="blob:photo"]')).toHaveLength(2));
  expect(screen.queryByText('AR')).not.toBeInTheDocument();
});

test.each([
  ['another organization or a missing project (404)', '99', NOT_FOUND, NOT_FOUND.message],
  ['an ID that is not a number (422)', 'abc', VALIDATION_ERROR, commonMessages.id.invalid],
  ['no projects.view (403)', '7', FORBIDDEN, FORBIDDEN.message],
])('%s: a page with the message and "Back to projects"', async (_name, id, code, message) => {
  const asked = answerProject(() =>
    errorResponse(code, code === VALIDATION_ERROR ? { id: [message] } : undefined),
  );
  open(`/projects/${id}/dashboard`);
  expect(await screen.findByRole('alert')).toHaveTextContent(message);
  expect(asked).toEqual([id]);
  expect(screen.queryByRole('button', { name: 'Try again' })).not.toBeInTheDocument();
  await userEvent.click(screen.getByRole('link', { name: 'Back to projects' }));
  expect(await screen.findByRole('heading', { name: 'Projects' })).toBeInTheDocument();
});

test('404 for another organization and for a missing project look the same', async () => {
  answerProject(() => errorResponse(NOT_FOUND));
  const first = open('/projects/99/dashboard');
  await screen.findByRole('heading', { name: 'Project not found' });
  const page = screen.getByRole('main').innerHTML;
  first.unmount();
  open('/projects/4294967295/dashboard');
  await screen.findByRole('heading', { name: 'Project not found' });
  expect(screen.getByRole('main').innerHTML).toBe(page);
});

test('"Could not load" with "Try again" loads the project again', async () => {
  let fail = true;
  answerProject(() =>
    fail ? errorResponse(INTERNAL_ERROR) : HttpResponse.json({ success: true, data: PROJECT }),
  );
  open();
  expect(await screen.findByText('Could not load.')).toBeInTheDocument();
  fail = false;
  await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
  expect(await screen.findByRole('heading', { level: 1, name: 'Skyline Residency' })).toBeVisible();
});

test('the menu opens with a button and closes with Escape, back on the button', async () => {
  answerProject();
  open();
  await screen.findByRole('heading', { level: 1, name: 'Skyline Residency' });
  const button = screen.getByRole('button', { name: 'Open menu' });
  await userEvent.click(button);
  const menu = screen.getByRole('dialog', { name: 'Menu' });
  expect(within(menu).getByRole('link', { name: 'Dashboard' })).toBeInTheDocument();
  within(menu).getByRole('button', { name: 'Close menu' }).focus();
  await userEvent.keyboard('{Escape}');
  expect(screen.queryByRole('dialog', { name: 'Menu' })).not.toBeInTheDocument();
  expect(button).toHaveFocus();

  await userEvent.click(button);
  await userEvent.click(screen.getByRole('button', { name: 'Close menu' }));
  expect(screen.queryByRole('dialog', { name: 'Menu' })).not.toBeInTheDocument();
  await userEvent.click(button);
  await userEvent.click(
    within(screen.getByRole('dialog', { name: 'Menu' })).getByRole('link', { name: 'Dashboard' }),
  );
  expect(screen.queryByRole('dialog', { name: 'Menu' })).not.toBeInTheDocument();
});

test('log out from the sidebar asks first, then shows the login page', async () => {
  answerProject();
  server.use(
    http.post(apiUrl('/auth/logout'), () => HttpResponse.json({ success: true, data: null })),
  );
  const { store } = open();
  await screen.findByRole('heading', { level: 1, name: 'Skyline Residency' });
  await userEvent.click(within(sidebar()).getByRole('button', { name: 'Log out' }));
  const dialog = screen.getByRole('dialog', { name: 'Log out?' });
  await userEvent.click(within(dialog).getByRole('button', { name: 'Log out' }));
  expect(await screen.findByRole('heading', { name: 'Welcome Back' })).toBeInTheDocument();
  expect(store.getState().auth.user).toBeNull();
});

test('a suspended organization shows the suspended screen', async () => {
  answerProject(() => errorResponse(ORGANIZATION_SUSPENDED));
  open(undefined, { withInterceptors: true });
  expect(await screen.findByRole('heading', { name: /suspended/i })).toBeInTheDocument();
});
