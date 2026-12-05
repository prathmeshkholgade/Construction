import { ONBOARDING_STEPS } from '@construction/shared';
import { act, screen } from '@testing-library/react';
import { Route, Routes, useLocation } from 'react-router';
import { ROUTE_PATHS } from '../../constants/routePaths.js';
import { sessionSet } from '../../slices/authSlice.js';
import { renderWithProviders } from '../../test/renderWithProviders.jsx';
import { makeSession } from '../../test/session.js';
import { startPath } from '../../utils/startPath.js';
import { AppRoutes } from '../AppRoutes.jsx';
import { GuestRoute } from '../GuestRoute.jsx';
import { ProtectedRoute } from '../ProtectedRoute.jsx';

const open = (path, session) =>
  renderWithProviders(<AppRoutes />, { path, preloadedState: session && { auth: session } });

test.each([
  ROUTE_PATHS.verifyEmail,
  ROUTE_PATHS.profile,
  ROUTE_PATHS.organization,
  ROUTE_PATHS.projects,
])('a visitor of %s sees the login page', (path) => {
  open(path);
  expect(screen.getByRole('heading', { name: 'Welcome Back' })).toBeInTheDocument();
});

test.each([
  [ONBOARDING_STEPS.verifyEmail, 'Verify Your Email'],
  [ONBOARDING_STEPS.profile, 'Complete your profile'],
  [ONBOARDING_STEPS.organization, 'Create your organization'],
  [null, 'Projects'],
])('a logged-in user with the next step %s is led away from the login page', (nextStep, title) => {
  open(ROUTE_PATHS.login, makeSession({ nextStep }));
  expect(screen.getByRole('heading', { name: title })).toBeInTheDocument();
});

describe('after the login', () => {
  const PAGE = '/projects/7/dashboard?tab=1';
  function ShowPath() {
    const { pathname, search } = useLocation();
    return `at ${pathname}${search}`;
  }
  const openPage = (exit, path = PAGE) =>
    renderWithProviders(
      <Routes>
        <Route element={<GuestRoute />}>
          <Route path={ROUTE_PATHS.login} element={<ShowPath />} />
        </Route>
        <Route element={<ProtectedRoute />}>
          <Route path="*" element={<ShowPath />} />
        </Route>
      </Routes>,
      { path, preloadedState: { auth: { ...makeSession({ user: null }), exit } } },
    );

  test.each([
    ['a visitor returns to the page they came for', null, null, PAGE],
    ['a user whose session ended returns to the same page', 'ended', null, PAGE],
    ['nobody returns to a page where someone logged out', 'loggedOut', null, ROUTE_PATHS.projects],
    ['an unfinished step comes first', null, ONBOARDING_STEPS.profile, ROUTE_PATHS.profile],
  ])('%s', (_name, exit, nextStep, expected) => {
    const { store } = openPage(exit);
    expect(screen.getByText('at /login')).toBeInTheDocument();
    act(() => store.dispatch(sessionSet(makeSession({ nextStep }))));
    expect(screen.getByText(`at ${expected}`)).toBeInTheDocument();
  });
});

test.each(['//example.com', '/\\example.com', 'https://example.com', undefined, 5])(
  'the address %j is ignored after the login',
  (path) => expect(startPath(null, path)).toBe(ROUTE_PATHS.projects),
);

describe('an unfinished onboarding step', () => {
  test.each([
    [ONBOARDING_STEPS.verifyEmail, ROUTE_PATHS.projects, 'Verify Your Email'],
    [ONBOARDING_STEPS.profile, ROUTE_PATHS.organization, 'Complete your profile'],
    [ONBOARDING_STEPS.organization, ROUTE_PATHS.projects, 'Create your organization'],
  ])('%s: %s leads to the step', (nextStep, path, title) => {
    open(path, makeSession({ nextStep }));
    expect(screen.getByRole('heading', { name: title })).toBeInTheDocument();
  });

  test('a new session with a step, after a 403, moves the user from the page to the step', () => {
    const { store } = open(ROUTE_PATHS.projects, makeSession());
    expect(screen.getByRole('heading', { name: 'Projects' })).toBeInTheDocument();
    act(() => store.dispatch(sessionSet(makeSession({ nextStep: ONBOARDING_STEPS.organization }))));
    expect(screen.getByRole('heading', { name: 'Create your organization' })).toBeInTheDocument();
  });

  test.each([
    [ONBOARDING_STEPS.verifyEmail, ROUTE_PATHS.changeEmail],
    [ONBOARDING_STEPS.profile, ROUTE_PATHS.profile],
  ])('%s: the pages of the step stay open (%s)', (nextStep, path) => {
    function ShowPath() {
      return `at ${useLocation().pathname}`;
    }
    renderWithProviders(
      <Routes>
        <Route element={<ProtectedRoute />}>
          <Route path="*" element={<ShowPath />} />
        </Route>
      </Routes>,
      { path, preloadedState: { auth: makeSession({ nextStep }) } },
    );
    expect(screen.getByText(`at ${path}`)).toBeInTheDocument();
  });
});
