import { sendSuccess } from '../../utils/responseHandler.js';
import * as service from './projectStructure.service.js';

// HTTP only. The organization comes from authorize, never from the request (DEC-012).

export async function getStructure(req, res) {
  sendSuccess(res, await service.getStructure(req.auth, req.validated.params.projectId));
}

export async function createItem(req, res) {
  const item = await service.createItem(
    req.auth,
    req.validated.params.projectId,
    req.validated.body,
  );
  sendSuccess(res, item, { status: 201 });
}

export async function generate(req, res) {
  const structure = await service.generate(
    req.auth,
    req.validated.params.projectId,
    req.validated.body,
  );
  sendSuccess(res, structure, { status: 201 });
}

export async function deleteItem(req, res) {
  const { projectId, itemId } = req.validated.params;
  sendSuccess(res, await service.deleteItem(req.auth, projectId, itemId));
}

export async function updateItem(req, res) {
  const { projectId, itemId } = req.validated.params;
  sendSuccess(res, await service.updateItem(req.auth, projectId, itemId, req.validated.body));
}

export async function saveItemSpecifications(req, res) {
  const { projectId, itemId } = req.validated.params;
  sendSuccess(
    res,
    await service.saveItemSpecifications(req.auth, projectId, itemId, req.validated.body),
  );
}

export async function moveItem(req, res) {
  const { projectId, itemId } = req.validated.params;
  sendSuccess(res, await service.moveItem(req.auth, projectId, itemId, req.validated.body));
}

export async function publish(req, res) {
  sendSuccess(res, await service.publish(req.auth, req.validated.params.projectId));
}
