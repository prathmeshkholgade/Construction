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
  // The pages of one open project share the app layout (routes/ProjectRoute.jsx).
  project: '/projects/:projectId',
  projectStructure: '/projects/:projectId/structure',
  projectStructureEdit: '/projects/:projectId/structure/edit',
};

/** The dashboard of one project: the open project is kept in the URL (module spec, "Projects"). */
export const dashboardPath = (projectId) => `/projects/${projectId}/dashboard`;
/** The project page (project module). */
export const projectPath = (projectId) => `/projects/${projectId}`;
/** The structure of a project (project-structure module). */
export const projectStructurePath = (projectId) => `/projects/${projectId}/structure`;
/** The structure editor (project-structure module). */
export const projectStructureEditPath = (projectId) => `/projects/${projectId}/structure/edit`;
