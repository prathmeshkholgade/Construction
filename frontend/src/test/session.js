/** The session object of the API for a user who finished onboarding. */
export const makeSession = (changes) => ({
  accessToken: 'access-token',
  user: { id: 1, email: 'asha@example.test', firstName: 'Asha', name: 'Asha Rao', photoPath: null },
  nextStep: null,
  organization: { id: 1, publicId: 'ORG-000001', name: 'Example Builders', logoPath: null },
  permissions: [],
  ...changes,
});
