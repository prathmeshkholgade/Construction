import { sendSuccess } from '../../utils/response.js';
import * as healthService from './health.service.js';

export async function getHealth(_req, res) {
  sendSuccess(res, await healthService.getHealth());
}
