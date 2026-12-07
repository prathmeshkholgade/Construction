import {
  createProjectSchema,
  idParamsSchema,
  listProjectsQuerySchema,
  PERMISSIONS,
  updateProjectSchema,
} from '@construction/shared';
import { Router } from 'express';
import { authenticate } from '../../middlewares/authenticate.js';
import { authorize } from '../../middlewares/authorize.js';
import { limitRequestsPerUser } from '../../middlewares/rateLimiter.js';
import { validate } from '../../middlewares/validate.js';
import { asyncWrap } from '../../utils/asyncWrap.js';
import { milestoneRoutes } from './milestone.routes.js';
import { partnerRoutes } from './partner.routes.js';
import * as projectController from './project.controller.js';

export const projectRoutes = Router();

projectRoutes.use(asyncWrap(authenticate));
// The shared per-user limiter (one counter per user across the routers that use it).
projectRoutes.use(limitRequestsPerUser);
projectRoutes.get(
  '/',
  asyncWrap(authorize(PERMISSIONS.projectsView)),
  validate({ query: listProjectsQuerySchema }),
  asyncWrap(projectController.listProjects),
);
projectRoutes.post(
  '/',
  asyncWrap(authorize(PERMISSIONS.projectsCreate)),
  validate({ body: createProjectSchema }),
  asyncWrap(projectController.createProject),
);
projectRoutes.get(
  '/:id',
  asyncWrap(authorize(PERMISSIONS.projectsView)),
  validate({ params: idParamsSchema }),
  asyncWrap(projectController.getProject),
);
projectRoutes.put(
  '/:id',
  asyncWrap(authorize(PERMISSIONS.projectsEdit)),
  validate({ params: idParamsSchema, body: updateProjectSchema }),
  asyncWrap(projectController.updateProject),
);

// Below one project. project-structure mounts its own router at /projects/:projectId/structure.
projectRoutes.use('/:projectId/milestones', milestoneRoutes);
projectRoutes.use('/:projectId/partners', partnerRoutes);
