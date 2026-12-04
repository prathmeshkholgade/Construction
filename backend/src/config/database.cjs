// Shared by the app (config/sequelize.js) and sequelize-cli (.sequelizerc).
require('./loadEnv.cjs');

function assertTestDatabase(name) {
  if (!name || !name.endsWith('_test')) {
    throw new Error(`Refusing to run: the test database name must end with _test (got "${name}")`);
  }
  return name;
}

const base = {
  username: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT || 3306),
  dialect: 'mysql',
  timezone: '+00:00',
  define: {
    underscored: true,
    timestamps: true,
    charset: 'utf8mb4',
    collate: 'utf8mb4_unicode_ci',
  },
  // Used by sequelize-cli db:create
  charset: 'utf8mb4',
  collate: 'utf8mb4_unicode_ci',
  seederStorage: 'sequelize',
};

const isTest = process.env.NODE_ENV === 'test';

module.exports = {
  development: { ...base, database: process.env.DB_NAME },
  test: {
    ...base,
    database: isTest ? assertTestDatabase(process.env.DB_NAME_TEST) : process.env.DB_NAME_TEST,
  },
  production: { ...base, database: process.env.DB_NAME },
  assertTestDatabase,
};
