// Paths relative to the API base URL (/api).
export const API_ENDPOINTS = {
  health: '/health',
  auth: {
    prefix: '/auth/',
    signUp: '/auth/signup',
    login: '/auth/login',
    logout: '/auth/logout',
    refresh: '/auth/refresh',
  },
  account: {
    verifyEmail: '/account/email/verify',
    resendCode: '/account/email/resend',
  },
};
