import { Router } from 'express';
import { accountRoutes } from '../modules/auth/account.routes.js';
import { authRoutes } from '../modules/auth/auth.routes.js';
import { organizationRoutes } from '../modules/auth/organization.routes.js';
import { healthRoutes } from '../modules/health/health.routes.js';
import { projectRoutes } from '../modules/project/project.routes.js';
import { projectStructureRoutes } from '../modules/project-structure/projectStructure.routes.js';

export const apiRoutes = Router();

// One line per module.
apiRoutes.use('/account', accountRoutes);
apiRoutes.use('/auth', authRoutes);
apiRoutes.use('/health', healthRoutes);
apiRoutes.use('/organizations', organizationRoutes);
// Above /projects: that router runs authenticate for every path before passing a request on.
apiRoutes.use('/projects/:projectId/structure', projectStructureRoutes);
apiRoutes.use('/projects', projectRoutes);
