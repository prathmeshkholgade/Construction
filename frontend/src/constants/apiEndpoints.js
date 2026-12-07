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
    // Project module: the partners and milestones of one project.
    partners: (projectId) => `/projects/${encodeURIComponent(projectId)}/partners`,
    milestones: (projectId) => `/projects/${encodeURIComponent(projectId)}/milestones`,
    milestone: (projectId, milestoneId) =>
      `/projects/${encodeURIComponent(projectId)}/milestones/${encodeURIComponent(milestoneId)}`,
    availablePartners: (projectId) =>
      `/projects/${encodeURIComponent(projectId)}/partners/available`,
    newPartner: (projectId) => `/projects/${encodeURIComponent(projectId)}/partners/new`,
    partner: (projectId, partnerId) =>
      `/projects/${encodeURIComponent(projectId)}/partners/${encodeURIComponent(partnerId)}`,
    partnerStatus: (projectId, partnerId) =>
      `/projects/${encodeURIComponent(projectId)}/partners/${encodeURIComponent(partnerId)}/status`,
    availableContacts: (projectId, partnerId) =>
      `/projects/${encodeURIComponent(projectId)}/partners/${encodeURIComponent(partnerId)}/contacts/available`,
    members: (projectId, partnerId) =>
      `/projects/${encodeURIComponent(projectId)}/partners/${encodeURIComponent(partnerId)}/members`,
    member: (projectId, partnerId, memberId) =>
      `/projects/${encodeURIComponent(projectId)}/partners/${encodeURIComponent(partnerId)}/members/${encodeURIComponent(memberId)}`,
    memberStatus: (projectId, partnerId, memberId) =>
      `/projects/${encodeURIComponent(projectId)}/partners/${encodeURIComponent(partnerId)}/members/${encodeURIComponent(memberId)}/status`,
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
