import pino from 'pino';
import { env } from '../config/env.js';

// A failed query carries its SQL and values, which can hold personal data and hashes.
const queryDetails = ['err', 'err.parent', 'err.original'].flatMap((path) => [
  `${path}.sql`,
  `${path}.parameters`,
]);

export const loggerOptions = {
  level: env.isTest ? 'silent' : env.LOG_LEVEL,
  redact: [
    'req.headers.authorization',
    'req.headers.cookie',
    'res.headers["set-cookie"]',
    '*.password',
    '*.token',
    '*.accessToken',
    '*.refreshToken',
    ...queryDetails,
  ],
};

export const logger = pino(loggerOptions);
