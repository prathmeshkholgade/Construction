const base = {
  testEnvironment: 'node',
  transform: { '\\.js$': ['babel-jest', { configFile: require.resolve('../babel.config.cjs') }] },
};

// Every test runs twice, because the API and the forms use different builds of Joi.
module.exports = {
  projects: [
    { ...base, displayName: 'api' },
    {
      ...base,
      displayName: 'browser',
      setupFiles: ['<rootDir>/jest.browserSetup.cjs'],
      moduleNameMapper: { '^joi$': require.resolve('joi/dist/joi-browser.min.js') },
    },
  ],
};
