import { sendSuccess } from '../../utils/responseHandler.js';
import * as service from './projectStructure.service.js';

// HTTP only. The organization comes from authorize, never from the request (DEC-012).

export async function getStructure(req, res) {
  sendSuccess(res, await service.getStructure(req.auth, req.validated.params.projectId));
}
