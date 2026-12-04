module.exports = {
  testEnvironment: 'node',
  setupFiles: ['<rootDir>/src/test/setupEnv.js'],
  transform: {
    '\\.c?js$': ['babel-jest', { configFile: require.resolve('../babel.config.cjs') }],
  },
};
