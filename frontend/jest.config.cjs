module.exports = {
  // Typing in forms is slow on a busy laptop with 8 GB of memory (AUTH-DEC-001).
  testTimeout: 15_000,
  testEnvironment: 'jest-fixed-jsdom',
  setupFilesAfterEnv: ['<rootDir>/src/test/setup.js'],
  moduleNameMapper: {
    '\\.css$': 'identity-obj-proxy',
    '[.](svg|png)$': '<rootDir>/src/test/fileStub.js',
    // import.meta.env does not exist under Jest
    'config/env\\.js$': '<rootDir>/src/test/env.js',
  },
  transform: {
    '\\.[cm]?jsx?$': ['babel-jest', { configFile: require.resolve('../babel.config.cjs') }],
  },
  // Transform ES modules in node_modules: every .mjs file, and packages that ship ESM as .js
  transformIgnorePatterns: [
    '/node_modules/(?!(react-router|@hookform|@open-draft|@remix-run|until-async|rettime)/).*(?<!\\.mjs)$',
  ],
};
