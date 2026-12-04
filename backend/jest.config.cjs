module.exports = {
  testEnvironment: 'node',
  // Real MySQL and HTTP on a busy computer. A lock that is never released still fails: MySQL waits 50 s.
  testTimeout: 15_000,
  globalSetup: '<rootDir>/src/test/migrateTestDatabase.cjs',
  setupFiles: ['<rootDir>/src/test/setupEnv.js'],
  transform: {
    '\\.c?js$': ['babel-jest', { configFile: require.resolve('../babel.config.cjs') }],
  },
};
