module.exports = {
  testEnvironment: 'node',
  transform: { '\\.js$': ['babel-jest', { configFile: require.resolve('../babel.config.cjs') }] },
};
