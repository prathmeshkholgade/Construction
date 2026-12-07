import {
  milestoneParamsSchema,
  milestoneSchema,
  PERMISSIONS,
  projectParamsSchema,
} from '@construction/shared';
import { Router } from 'express';
import { authorize } from '../../middlewares/authorize.js';
import { validate } from '../../middlewares/validate.js';
import { asyncWrap } from '../../utils/asyncWrap.js';
import * as milestoneController from './milestone.controller.js';

// Mounted by projectRoutes at /:projectId/milestones, after authenticate (DEC-015).
export const milestoneRoutes = Router({ mergeParams: true });

const canView = asyncWrap(authorize(PERMISSIONS.projectsView));
const canManage = asyncWrap(authorize(PERMISSIONS.milestonesManage));

milestoneRoutes.get(
  '/',
  canView,
  validate({ params: projectParamsSchema }),
  asyncWrap(milestoneController.listMilestones),
);
milestoneRoutes.post(
  '/',
  canManage,
  validate({ params: projectParamsSchema, body: milestoneSchema }),
  asyncWrap(milestoneController.createMilestone),
);
milestoneRoutes.put(
  '/:milestoneId',
  canManage,
  validate({ params: milestoneParamsSchema, body: milestoneSchema }),
  asyncWrap(milestoneController.updateMilestone),
);
milestoneRoutes.delete(
  '/:milestoneId',
  canManage,
  validate({ params: milestoneParamsSchema }),
  asyncWrap(milestoneController.deleteMilestone),
);
