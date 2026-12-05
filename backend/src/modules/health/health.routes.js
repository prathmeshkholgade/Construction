import { Router } from 'express';
import { asyncWrap } from '../../utils/asyncWrap.js';
import * as healthController from './health.controller.js';

export const healthRoutes = Router();

healthRoutes.get('/', asyncWrap(healthController.getHealth));
