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

/** At most 50 of the organization's partners not on this project, and meta { total }. */
export async function listAvailablePartners({ projectId, search }) {
  const { data } = await axiosClient.get(API_ENDPOINTS.projects.availablePartners(projectId), {
    params: search ? { search } : undefined,
  });
  return { partners: data.data, meta: data.meta };
}

/** Choose an organization: { partnerId, partnerRole, projectRole }. Resolves to Partner detail. */
export async function addPartnerToProject({ projectId, values }) {
  const { data } = await axiosClient.post(API_ENDPOINTS.projects.partners(projectId), values);
  return data.data;
}

/** Add Organization: the partner with its primary contact (createPartnerSchema). */
export async function createPartner({ projectId, values }) {
  const { data } = await axiosClient.post(API_ENDPOINTS.projects.newPartner(projectId), values);
  return data.data;
}

/** Partner detail: the partner on this project, its primary contact and its members. */
export async function getPartner({ projectId, partnerId }) {
  const { data } = await axiosClient.get(API_ENDPOINTS.projects.partner(projectId, partnerId));
  return data.data;
}

/** Edit Organization: the partner, its role here and its primary contact. Resolves to Partner detail. */
export async function updatePartner({ projectId, partnerId, values }) {
  const { data } = await axiosClient.put(
    API_ENDPOINTS.projects.partner(projectId, partnerId),
    values,
  );
  return data.data;
}

/** Deactivates or activates the partner on this project only. Resolves to the Partner row. */
export async function setPartnerStatus({ projectId, partnerId, status }) {
  const { data } = await axiosClient.patch(
    API_ENDPOINTS.projects.partnerStatus(projectId, partnerId),
    { status },
  );
  return data.data;
}

/** Add Member: the partner's contacts not assigned on this project, by full name. */
export async function listAvailableContacts({ projectId, partnerId }) {
  const { data } = await axiosClient.get(
    API_ENDPOINTS.projects.availableContacts(projectId, partnerId),
  );
  return data.data;
}

/** Add Member: an existing contact (contactId) or a new one (contact), with a project role. */
export async function addMember({ projectId, partnerId, values }) {
  const { data } = await axiosClient.post(
    API_ENDPOINTS.projects.members(projectId, partnerId),
    values,
  );
  return data.data;
}

/** Edit Member: the contact's details (every project of the partner) and the role here. */
export async function updateMember({ projectId, partnerId, memberId, values }) {
  const { data } = await axiosClient.put(
    API_ENDPOINTS.projects.member(projectId, partnerId, memberId),
    values,
  );
  return data.data;
}

/** Deactivates or activates a member on this project. Resolves to the Member. */
export async function setMemberStatus({ projectId, partnerId, memberId, status }) {
  const { data } = await axiosClient.patch(
    API_ENDPOINTS.projects.memberStatus(projectId, partnerId, memberId),
    { status },
  );
  return data.data;
}

/** Add Milestone. Resolves to the Milestone, with the next gate code. */
export async function createMilestone({ projectId, values }) {
  const { data } = await axiosClient.post(API_ENDPOINTS.projects.milestones(projectId), values);
  return data.data;
}

/** Edit Milestone. The gate code does not change. Resolves to the Milestone. */
export async function updateMilestone({ projectId, milestoneId, values }) {
  const { data } = await axiosClient.put(
    API_ENDPOINTS.projects.milestone(projectId, milestoneId),
    values,
  );
  return data.data;
}

/** Deletes a milestone; its gate code is never given again. */
export async function deleteMilestone({ projectId, milestoneId }) {
  await axiosClient.delete(API_ENDPOINTS.projects.milestone(projectId, milestoneId));
  return { milestoneId };
}
