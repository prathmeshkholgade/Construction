module.exports = {
  testEnvironment: 'node',
  globalSetup: '<rootDir>/src/test/migrateTestDatabase.cjs',
  setupFiles: ['<rootDir>/src/test/setupEnv.js'],
  transform: {
    '\\.c?js$': ['babel-jest', { configFile: require.resolve('../babel.config.cjs') }],
  },
};
