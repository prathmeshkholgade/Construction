import {
  createProjectSchema,
  idParamsSchema,
  listProjectsQuerySchema,
  PERMISSIONS,
} from '@construction/shared';
import { Router } from 'express';
import { authenticate } from '../../middlewares/authenticate.js';
import { authorize } from '../../middlewares/authorize.js';
import { validate } from '../../middlewares/validate.js';
import { asyncWrap } from '../../utils/asyncWrap.js';
import * as projectController from './project.controller.js';

export const projectRoutes = Router();

projectRoutes.use(asyncWrap(authenticate));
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
