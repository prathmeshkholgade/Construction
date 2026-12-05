import {
  forgotPasswordSchema,
  loginSchema,
  resetLinkSchema,
  resetPasswordSchema,
  signUpSchema,
} from '@construction/shared';
import { ipKeyGenerator } from 'express-rate-limit';
import { Router } from 'express';
import { createRateLimiter } from '../../middlewares/rateLimiter.js';
import { validate } from '../../middlewares/validate.js';
import { asyncWrap } from '../../utils/asyncWrap.js';
import * as authController from './auth.controller.js';
import * as passwordController from './password.controller.js';

const MINUTE_MS = 60 * 1000;

// Only wrong passwords count. These run after validate, so the email is already tidied.
const failedLogins = {
  windowMs: 15 * MINUTE_MS,
  skipSuccessfulRequests: true,
  requestWasSuccessful: (_req, res) => res.statusCode !== 401,
};
const limitLoginsPerAddress = createRateLimiter({ ...failedLogins, limit: 100 });
const limitLoginsPerAccount = createRateLimiter({
  ...failedLogins,
  limit: 10,
  keyGenerator: (req) => `${ipKeyGenerator(req.ip)} ${req.validated.body.email}`,
});

const limitSignUps = createRateLimiter({ windowMs: 60 * MINUTE_MS, limit: 20 });
const limitResetRequests = createRateLimiter({ windowMs: 60 * MINUTE_MS, limit: 20 });
// Checking a link and setting the password count together.
const limitResetLinks = createRateLimiter({ windowMs: 15 * MINUTE_MS, limit: 20 });

export const authRoutes = Router();

authRoutes.post(
  '/signup',
  validate({ body: signUpSchema }),
  limitSignUps,
  asyncWrap(authController.signUp),
);
authRoutes.post(
  '/login',
  validate({ body: loginSchema }),
  limitLoginsPerAddress,
  limitLoginsPerAccount,
  asyncWrap(authController.login),
);
authRoutes.post('/refresh', asyncWrap(authController.refresh));
authRoutes.post('/logout', asyncWrap(authController.logout));
authRoutes.post(
  '/password/forgot',
  validate({ body: forgotPasswordSchema }),
  limitResetRequests,
  asyncWrap(passwordController.forgotPassword),
);
authRoutes.post(
  '/password/check-link',
  validate({ body: resetLinkSchema }),
  limitResetLinks,
  asyncWrap(passwordController.checkResetLink),
);
authRoutes.post(
  '/password/reset',
  validate({ body: resetPasswordSchema }),
  limitResetLinks,
  asyncWrap(passwordController.resetPassword),
);
