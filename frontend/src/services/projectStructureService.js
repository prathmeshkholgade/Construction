import { API_ENDPOINTS } from '../constants/apiEndpoints.js';
import { axiosClient } from './axiosClient.js';

// Project Structure API (docs/modules/project-structure/README.md, "Endpoints"). One function per
// endpoint; each resolves to the `data` of the answer.
const urls = API_ENDPOINTS.projectStructure;
const dataOf = ({ data }) => data.data;

/** The Structure object: the whole tree in one request. */
export async function getStructure(projectId) {
  return dataOf(await axiosClient.get(urls.structure(projectId)));
}

/** values: { parentId, itemType, name, code, specifications? }. Resolves to the new Item. */
export async function createItem(projectId, values) {
  return dataOf(await axiosClient.post(urls.items(projectId), values));
}

/** values: { itemType, name, code }. Resolves to the Item. */
export async function updateItem(projectId, itemId, values) {
  return dataOf(await axiosClient.put(urls.item(projectId, itemId), values));
}

/** Saves the whole list. Resolves to the Item with its specifications. */
export async function saveSpecifications(projectId, itemId, specifications) {
  return dataOf(
    await axiosClient.put(`${urls.item(projectId, itemId)}/specifications`, { specifications }),
  );
}

/** position: the place among its siblings after the move. Resolves to { parentId, itemIds }. */
export async function moveItem(projectId, itemId, position) {
  return dataOf(await axiosClient.patch(`${urls.item(projectId, itemId)}/position`, { position }));
}

/** Resolves to { total, byLevel: [{ level, itemType, count }] }. */
export async function deleteItem(projectId, itemId) {
  return dataOf(await axiosClient.delete(urls.item(projectId, itemId)));
}

/** values: { parentId, levels }. Resolves to the Structure with the new items. */
export async function generate(projectId, values) {
  return dataOf(await axiosClient.post(urls.generate(projectId), values));
}

/** Resolves to the published Structure (also when it already was). */
export async function publish(projectId) {
  return dataOf(await axiosClient.post(urls.publish(projectId)));
}
