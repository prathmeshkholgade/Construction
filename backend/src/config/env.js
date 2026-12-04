import Joi from 'joi';
import './loadEnv.cjs';

// Developer-facing configuration, not user input: default Joi messages are fine here.
const duration = Joi.string().pattern(/^\d+[smhd]$/, 'duration such as 15m or 7d');

const envSchema = Joi.object({
  NODE_ENV: Joi.string().valid('development', 'test', 'production').default('development'),
  PORT: Joi.number().port().default(5000),
  CORS_ORIGINS: Joi.string().default('http://localhost:5173'),
  LOG_LEVEL: Joi.string()
    .valid('fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent')
    .default('info'),
  DB_HOST: Joi.string().default('127.0.0.1'),
  DB_PORT: Joi.number().port().default(3306),
  DB_USER: Joi.string().required(),
  DB_PASSWORD: Joi.string().allow('').default(''),
  DB_NAME: Joi.string().required(),
  DB_NAME_TEST: Joi.string()
    .pattern(/_test$/, 'name ending with _test')
    .when('NODE_ENV', { is: 'test', then: Joi.required() }),
  JWT_ACCESS_SECRET: Joi.string().min(32).required(),
  JWT_REFRESH_SECRET: Joi.string().min(32).invalid(Joi.ref('JWT_ACCESS_SECRET')).required(),
  JWT_ACCESS_EXPIRES_IN: duration.default('15m'),
  JWT_REFRESH_EXPIRES_IN: duration.default('7d'),
  BCRYPT_ROUNDS: Joi.number().integer().min(4).max(15).default(12),
  UPLOAD_DIR: Joi.string().default('uploads'),
});

export function parseEnv(source) {
  const { value, error } = envSchema.validate(source, { abortEarly: false, stripUnknown: true });
  if (error) {
    // Names and rules only: never print the values.
    const problems = error.details.map((d) => `- ${d.path.join('.')}: ${d.type}`).join('\n');
    throw new Error(`Invalid environment variables (see backend/env.example):\n${problems}`);
  }
  return Object.freeze({
    ...value,
    CORS_ORIGINS: value.CORS_ORIGINS.split(',')
      .map((origin) => origin.trim())
      .filter(Boolean),
    isProduction: value.NODE_ENV === 'production',
    isTest: value.NODE_ENV === 'test',
  });
}

export const env = parseEnv(process.env);
