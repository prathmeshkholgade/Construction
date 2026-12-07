import {
  createStructureItemSchema,
  generateStructureSchema,
  PERMISSIONS,
  structureParamsSchema,
} from '@construction/shared';
import { Router } from 'express';
import { authenticate } from '../../middlewares/authenticate.js';
import { authorize } from '../../middlewares/authorize.js';
import { validate } from '../../middlewares/validate.js';
import { asyncWrap } from '../../utils/asyncWrap.js';
import * as controller from './projectStructure.controller.js';

// Mounted at /api/projects/:projectId/structure (README, "Interfaces"). mergeParams gives the
// routes :projectId from the mount path.
export const projectStructureRoutes = Router({ mergeParams: true });

projectStructureRoutes.use(asyncWrap(authenticate));
projectStructureRoutes.get(
  '/',
  asyncWrap(authorize(PERMISSIONS.projectsView)),
  validate({ params: structureParamsSchema }),
  asyncWrap(controller.getStructure),
);

const manage = asyncWrap(authorize(PERMISSIONS.projectStructureManage));

projectStructureRoutes.post(
  '/items',
  manage,
  validate({ params: structureParamsSchema, body: createStructureItemSchema }),
  asyncWrap(controller.createItem),
);

projectStructureRoutes.post(
  '/generate',
  manage,
  validate({ params: structureParamsSchema, body: generateStructureSchema }),
  asyncWrap(controller.generate),
);
