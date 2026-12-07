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
  // Project module (docs/modules/project/figma.md, design answer 1).
  editProject: '/projects/:projectId/edit',
  newPartner: '/projects/:projectId/organizations/new',
  partner: '/projects/:projectId/organizations/:partnerId',
  editPartner: '/projects/:projectId/organizations/:partnerId/edit',
  projectStructureEdit: '/projects/:projectId/structure/edit',
};

/** The dashboard of one project: the open project is kept in the URL (module spec, "Projects"). */
export const dashboardPath = (projectId) => `/projects/${projectId}/dashboard`;
/** The project page (project module). */
export const projectPath = (projectId) => `/projects/${projectId}`;
/** The structure of a project (project-structure module). */
export const projectStructurePath = (projectId) => `/projects/${projectId}/structure`;
/** Edit Project (project module). */
export const editProjectPath = (projectId) => `/projects/${projectId}/edit`;
/** Organization Detail: one partner on one project (project module). */
export const organizationPath = (projectId, partnerId) =>
  `/projects/${projectId}/organizations/${partnerId}`;
/** Add Organization: a new partner for this project (project module). */
export const newPartnerPath = (projectId) => `/projects/${projectId}/organizations/new`;
/** Edit Organization (project module). */
export const editPartnerPath = (projectId, partnerId) =>
  `/projects/${projectId}/organizations/${partnerId}/edit`;
/** The structure editor (project-structure module). */
export const projectStructureEditPath = (projectId) => `/projects/${projectId}/structure/edit`;
