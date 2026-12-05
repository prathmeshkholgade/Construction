import { createOrganizationSchema } from '@construction/shared';
import { Router } from 'express';
import { authenticate } from '../../middlewares/authenticate.js';
import { authorize } from '../../middlewares/authorize.js';
import { requireCompleteProfile } from '../../middlewares/requireVerifiedEmail.js';
import { uploadImage } from '../../middlewares/uploadImage.js';
import { validate } from '../../middlewares/validate.js';
import { asyncWrap } from '../../utils/asyncWrap.js';
import * as organizationController from './organization.controller.js';

export const organizationRoutes = Router();

organizationRoutes.use(asyncWrap(authenticate));
// The profile is checked before the file is read, so a refused request stores nothing.
organizationRoutes.post(
  '/',
  requireCompleteProfile,
  uploadImage('logo'),
  validate({ body: createOrganizationSchema }),
  asyncWrap(organizationController.createOrganization),
);
organizationRoutes.get(
  '/current',
  asyncWrap(authorize()),
  asyncWrap(organizationController.getCurrentOrganization),
);
organizationRoutes.get(
  '/current/logo',
  asyncWrap(authorize()),
  asyncWrap(organizationController.sendLogo),
);
