import { Router } from 'express';
import { healthRoutes } from '../modules/health/health.routes.js';

export const apiRoutes = Router();

// One line per module.
apiRoutes.use('/health', healthRoutes);
