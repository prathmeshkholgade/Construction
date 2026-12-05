import { PERMISSIONS, projectParamsSchema, projectPartnerParamsSchema } from '@construction/shared';
import { Router } from 'express';
import { authorize } from '../../middlewares/authorize.js';
import { validate } from '../../middlewares/validate.js';
import { asyncWrap } from '../../utils/asyncWrap.js';
import * as partnerController from './partner.controller.js';

// Mounted by projectRoutes at /:projectId/partners, after authenticate. Fixed paths such as
// /available come before /:partnerId.
export const partnerRoutes = Router({ mergeParams: true });

const canView = asyncWrap(authorize(PERMISSIONS.projectsView));

partnerRoutes.get(
  '/',
  canView,
  validate({ params: projectParamsSchema }),
  asyncWrap(partnerController.listPartners),
);
partnerRoutes.get(
  '/:partnerId',
  canView,
  validate({ params: projectPartnerParamsSchema }),
  asyncWrap(partnerController.getPartner),
);
