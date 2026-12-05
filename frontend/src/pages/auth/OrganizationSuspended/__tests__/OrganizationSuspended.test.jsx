import { ERROR_CODES } from '@construction/shared';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { AppRoutes } from '../../../../routes/AppRoutes.jsx';
import { renderWithProviders } from '../../../../test/renderWithProviders.jsx';
import { apiUrl, errorResponse, server } from '../../../../test/server.js';
import { makeSession } from '../../../../test/session.js';

/** The button of the screen; the "X" of the top bar asks first, as on every page. */
const logOutButton = () =>
  within(screen.getByRole('region', { name: 'Organization suspended' })).getByRole('button', {
    name: 'Log out',
  });
const open = (path = '/projects') =>
  renderWithProviders(<AppRoutes />, {
    path,
    preloadedState: { auth: { ...makeSession(), organizationSuspended: true } },
  });

test.each(['/projects', '/onboarding/ready', '/projects/new'])(
  'replaces %s with one screen: the shared message and "Log out"',
  (path) => {
    open(path);
    expect(screen.getByRole('heading', { name: 'Organization suspended' })).toBeInTheDocument();
    expect(screen.getByText(ERROR_CODES.ORGANIZATION_SUSPENDED.message)).toBeInTheDocument();
    expect(screen.getAllByRole('heading')).toHaveLength(1);
  },
);

test('"Log out" ends the session and opens the login page', async () => {
  server.use(
    http.post(apiUrl('/auth/logout'), () => HttpResponse.json({ success: true, data: null })),
  );
  const { store } = open();
  await userEvent.click(logOutButton());
  expect(await screen.findByRole('heading', { name: 'Welcome Back' })).toBeInTheDocument();
  expect(store.getState().auth).toMatchObject({ user: null, organizationSuspended: false });
});

test('a failed log out says why and stays', async () => {
  server.use(http.post(apiUrl('/auth/logout'), () => errorResponse(ERROR_CODES.INTERNAL_ERROR)));
  open();
  await userEvent.click(logOutButton());
  expect(await screen.findByRole('alert')).toHaveTextContent(ERROR_CODES.INTERNAL_ERROR.message);
  expect(screen.getByRole('heading', { name: 'Organization suspended' })).toBeInTheDocument();
});
