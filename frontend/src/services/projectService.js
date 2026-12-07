import { API_ENDPOINTS } from '../constants/apiEndpoints.js';
import { axiosClient } from './axiosClient.js';

// The project module's API (docs/modules/project/README.md, "Interfaces"). IDs are sent as written
// in the address, so the API checks them.

/** The project's partners in the order added, and meta { total, activeCount }. */
export async function listPartners(projectId) {
  const { data } = await axiosClient.get(API_ENDPOINTS.projects.partners(projectId));
  return { partners: data.data, meta: data.meta };
}

/** The project's milestones by planned date, then gate code, and meta { total }. */
export async function listMilestones(projectId) {
  const { data } = await axiosClient.get(API_ENDPOINTS.projects.milestones(projectId));
  return { milestones: data.data, meta: data.meta };
}

/** Saves the project's fields (updateProjectSchema). Resolves to the saved project. */
export async function updateProject({ projectId, values }) {
  const { data } = await axiosClient.put(API_ENDPOINTS.projects.one(projectId), values);
  return data.data;
}
