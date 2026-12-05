import Joi from 'joi';
import './loadEnv.cjs';

// Developer-facing configuration, not user input: default Joi messages are fine here.
const duration = Joi.string().pattern(/^\d+[smhd]$/, 'duration such as 15m or 7d');

// Only with real email. Tests and development without SMTP write emails to files instead.
const smtpSetting = (schema) => schema.when('MAIL_DRIVER', { is: 'smtp', then: Joi.required() });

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
  JWT_ACCESS_EXPIRES_IN: duration.default('15m'),
  VERIFICATION_CODE_SECRET: Joi.string().min(32).required(),
  MAIL_DRIVER: Joi.string()
    .valid('smtp', 'file')
    .default('smtp')
    // A test can never send real email, and production never only writes files.
    .when('NODE_ENV', {
      switch: [
        { is: 'test', then: Joi.valid(Joi.override, 'file').required() },
        { is: 'production', then: Joi.invalid('file') },
      ],
    }),
  MAIL_DIR: Joi.string().default('mail'),
  MAIL_FROM: smtpSetting(Joi.string()),
  SMTP_HOST: smtpSetting(Joi.string()),
  SMTP_PORT: Joi.number().port().default(465),
  SMTP_SECURE: Joi.boolean().default(true),
  SMTP_USER: smtpSetting(Joi.string()),
  SMTP_PASS: smtpSetting(Joi.string()),
  BCRYPT_ROUNDS: Joi.number().integer().min(4).max(15).default(12),
  UPLOAD_DIR: Joi.string().default('uploads'),
  // The address of the web app, for links in emails.
  APP_URL: Joi.string()
    .uri({ scheme: ['http', 'https'] })
    .when('NODE_ENV', {
      is: 'production',
      then: Joi.required(),
      otherwise: Joi.string().default('http://localhost:5173'),
    }),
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
