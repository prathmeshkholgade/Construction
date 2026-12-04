import { ONBOARDING_STEPS } from '@construction/shared';
import { screen } from '@testing-library/react';
import { ROUTE_PATHS } from '../../constants/routePaths.js';
import { renderWithProviders } from '../../test/renderWithProviders.jsx';
import { makeSession } from '../../test/session.js';
import { AppRoutes } from '../AppRoutes.jsx';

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
  [ONBOARDING_STEPS.verifyEmail, 'Verify email'],
  [ONBOARDING_STEPS.profile, 'Complete your profile'],
  [ONBOARDING_STEPS.organization, 'Create your organization'],
  [null, 'Projects'],
])('a logged-in user with the next step %s is led away from the login page', (nextStep, title) => {
  open(ROUTE_PATHS.login, makeSession({ nextStep }));
  expect(screen.getByRole('heading', { name: title })).toBeInTheDocument();
});
