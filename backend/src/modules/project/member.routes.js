import {
  addMemberSchema,
  memberParamsSchema,
  memberStatusSchema,
  PERMISSIONS,
  projectPartnerParamsSchema,
  updateMemberSchema,
} from '@construction/shared';
import { Router } from 'express';
import { authorize } from '../../middlewares/authorize.js';
import { validate } from '../../middlewares/validate.js';
import { asyncWrap } from '../../utils/asyncWrap.js';
import * as memberController from './member.controller.js';

// Mounted by partnerRoutes at /:partnerId, so under /projects/:projectId/partners/:partnerId.
export const memberRoutes = Router({ mergeParams: true });

const canManage = asyncWrap(authorize(PERMISSIONS.partnersManage));

memberRoutes.get(
  '/contacts/available',
  canManage,
  validate({ params: projectPartnerParamsSchema }),
  asyncWrap(memberController.listAvailableContacts),
);
memberRoutes.post(
  '/members',
  canManage,
  validate({ params: projectPartnerParamsSchema, body: addMemberSchema }),
  asyncWrap(memberController.addMember),
);
memberRoutes.put(
  '/members/:memberId',
  canManage,
  validate({ params: memberParamsSchema, body: updateMemberSchema }),
  asyncWrap(memberController.updateMember),
);
memberRoutes.patch(
  '/members/:memberId/status',
  canManage,
  validate({ params: memberParamsSchema, body: memberStatusSchema }),
  asyncWrap(memberController.setMemberStatus),
);
