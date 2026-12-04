import { verifyEmailSchema } from '@construction/shared';
import { Router } from 'express';
import { authenticate } from '../../middlewares/authenticate.js';
import { validate } from '../../middlewares/validate.js';
import { asyncWrap } from '../../utils/asyncWrap.js';
import * as authController from './auth.controller.js';

/** The logged-in user's own data. */
export const accountRoutes = Router();

accountRoutes.use(asyncWrap(authenticate));
accountRoutes.post('/logout-all', asyncWrap(authController.logoutAll));
accountRoutes.post(
  '/email/verify',
  validate({ body: verifyEmailSchema }),
  asyncWrap(authController.verifyEmail),
);
accountRoutes.post('/email/resend', asyncWrap(authController.resendCode));
