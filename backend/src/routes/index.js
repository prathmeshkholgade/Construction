import { Router } from 'express';
import { authRoutes } from '../modules/auth/auth.routes.js';
import { healthRoutes } from '../modules/health/health.routes.js';

export const apiRoutes = Router();

// One line per module.
apiRoutes.use('/auth', authRoutes);
apiRoutes.use('/health', healthRoutes);
