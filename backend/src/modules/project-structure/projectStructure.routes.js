import {
  createStructureItemSchema,
  generateStructureSchema,
  moveStructureItemSchema,
  PERMISSIONS,
  structureItemParamsSchema,
  structureParamsSchema,
  structureSpecificationsSchema,
  updateStructureItemSchema,
} from '@construction/shared';
import { Router } from 'express';
import { authenticate } from '../../middlewares/authenticate.js';
import { authorize } from '../../middlewares/authorize.js';
import { limitRequestsPerUser } from '../../middlewares/rateLimiter.js';
import { validate } from '../../middlewares/validate.js';
import { asyncWrap } from '../../utils/asyncWrap.js';
import * as controller from './projectStructure.controller.js';

// Mounted at /api/projects/:projectId/structure (README, "Interfaces"). mergeParams gives the
// routes :projectId from the mount path.
export const projectStructureRoutes = Router({ mergeParams: true });

// authenticate first, then the shared per-user limiter (product owner, 2026-12-07): 300 requests
// a minute per user, one counter with /projects. This router sits above /projects, so it needs its own.
projectStructureRoutes.use(asyncWrap(authenticate));
projectStructureRoutes.use(limitRequestsPerUser);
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

projectStructureRoutes.delete(
  '/items/:itemId',
  manage,
  validate({ params: structureItemParamsSchema }),
  asyncWrap(controller.deleteItem),
);

projectStructureRoutes.put(
  '/items/:itemId',
  manage,
  validate({ params: structureItemParamsSchema, body: updateStructureItemSchema }),
  asyncWrap(controller.updateItem),
);

projectStructureRoutes.put(
  '/items/:itemId/specifications',
  manage,
  validate({ params: structureItemParamsSchema, body: structureSpecificationsSchema }),
  asyncWrap(controller.saveItemSpecifications),
);

projectStructureRoutes.patch(
  '/items/:itemId/position',
  manage,
  validate({ params: structureItemParamsSchema, body: moveStructureItemSchema }),
  asyncWrap(controller.moveItem),
);

projectStructureRoutes.post(
  '/publish',
  manage,
  validate({ params: structureParamsSchema }),
  asyncWrap(controller.publish),
);
