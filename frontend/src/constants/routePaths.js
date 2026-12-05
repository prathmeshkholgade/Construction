export const ROUTE_PATHS = {
  home: '/',
  login: '/login',
  signUp: '/signup',
  forgotPassword: '/forgot-password',
  verifyEmail: '/verify-email',
  changeEmail: '/verify-email/change',
  resetPassword: '/reset-password',
  resetSuccess: '/reset-password/success',
  profile: '/onboarding/profile',
  organization: '/onboarding/organization',
  organizationReady: '/onboarding/ready',
  projects: '/projects',
  createProject: '/projects/new',
  dashboard: '/projects/:projectId/dashboard',
};

/** The dashboard of one project: the open project is kept in the URL (module spec, "Projects"). */
export const dashboardPath = (projectId) => `/projects/${projectId}/dashboard`;
