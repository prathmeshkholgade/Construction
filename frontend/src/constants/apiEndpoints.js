// Paths relative to the API base URL (/api).
export const API_ENDPOINTS = {
  health: '/health',
  auth: {
    prefix: '/auth/',
    signUp: '/auth/signup',
    login: '/auth/login',
    logout: '/auth/logout',
    refresh: '/auth/refresh',
    forgotPassword: '/auth/password/forgot',
    checkResetLink: '/auth/password/check-link',
    resetPassword: '/auth/password/reset',
  },
  organizations: {
    create: '/organizations',
    current: '/organizations/current',
  },
  projects: {
    list: '/projects',
    create: '/projects',
    one: (id) => `/projects/${encodeURIComponent(id)}`,
  },
  account: {
    verifyEmail: '/account/email/verify',
    resendCode: '/account/email/resend',
    changeEmail: '/account/email',
    profile: '/account/profile',
  },
  // Project Structure module: one router at /projects/:projectId/structure.
  projectStructure: {
    structure: (projectId) => `/projects/${encodeURIComponent(projectId)}/structure`,
    items: (projectId) => `/projects/${encodeURIComponent(projectId)}/structure/items`,
    item: (projectId, itemId) =>
      `/projects/${encodeURIComponent(projectId)}/structure/items/${encodeURIComponent(itemId)}`,
    generate: (projectId) => `/projects/${encodeURIComponent(projectId)}/structure/generate`,
    publish: (projectId) => `/projects/${encodeURIComponent(projectId)}/structure/publish`,
  },
};
