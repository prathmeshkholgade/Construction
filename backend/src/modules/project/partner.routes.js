import {
  addPartnerToProjectSchema,
  availablePartnersQuerySchema,
  createPartnerSchema,
  PERMISSIONS,
  projectParamsSchema,
  projectPartnerParamsSchema,
  projectPartnerStatusSchema,
  updatePartnerSchema,
} from '@construction/shared';
import { Router } from 'express';
import { authorize } from '../../middlewares/authorize.js';
import { validate } from '../../middlewares/validate.js';
import { asyncWrap } from '../../utils/asyncWrap.js';
import { memberRoutes } from './member.routes.js';
import * as partnerController from './partner.controller.js';

// Mounted by projectRoutes at /:projectId/partners, after authenticate. Fixed paths such as
// /available come before /:partnerId.
export const partnerRoutes = Router({ mergeParams: true });

const canView = asyncWrap(authorize(PERMISSIONS.projectsView));
const canManage = asyncWrap(authorize(PERMISSIONS.partnersManage));

partnerRoutes.get(
  '/',
  canView,
  validate({ params: projectParamsSchema }),
  asyncWrap(partnerController.listPartners),
);
partnerRoutes.post(
  '/',
  canManage,
  validate({ params: projectParamsSchema, body: addPartnerToProjectSchema }),
  asyncWrap(partnerController.addPartnerToProject),
);
partnerRoutes.get(
  '/available',
  canManage,
  validate({ params: projectParamsSchema, query: availablePartnersQuerySchema }),
  asyncWrap(partnerController.listAvailablePartners),
);
partnerRoutes.post(
  '/new',
  canManage,
  validate({ params: projectParamsSchema, body: createPartnerSchema }),
  asyncWrap(partnerController.createPartner),
);
partnerRoutes.get(
  '/:partnerId',
  canView,
  validate({ params: projectPartnerParamsSchema }),
  asyncWrap(partnerController.getPartner),
);
partnerRoutes.put(
  '/:partnerId',
  canManage,
  validate({ params: projectPartnerParamsSchema, body: updatePartnerSchema }),
  asyncWrap(partnerController.updatePartner),
);
partnerRoutes.patch(
  '/:partnerId/status',
  canManage,
  validate({ params: projectPartnerParamsSchema, body: projectPartnerStatusSchema }),
  asyncWrap(partnerController.setPartnerStatus),
);
partnerRoutes.use('/:partnerId', memberRoutes);
