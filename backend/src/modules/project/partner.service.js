import { ExpressError } from '../../utils/ExpressError.js';
import { presentPartnerDetail, presentPartnerRow } from './partner.presenters.js';
import * as partnerRepository from './partner.repository.js';

export async function requireProject(organizationId, projectId, transaction) {
  const project = await partnerRepository.findProject(organizationId, projectId, transaction);
  if (!project) throw new ExpressError('NOT_FOUND');
  return project;
}

/** The Organizations table: partners in the order added, with their active headcount. */
export async function listPartners(organizationId, projectId) {
  await requireProject(organizationId, projectId);
  const projectPartners = await partnerRepository.findProjectPartners(organizationId, projectId);
  const counts = await partnerRepository.countActiveMembers(projectPartners.map(({ id }) => id));
  return {
    partners: projectPartners.map((pp) => presentPartnerRow(pp, counts[pp.id] ?? 0)),
    meta: {
      total: projectPartners.length,
      activeCount: projectPartners.filter(({ status }) => status === 'active').length,
    },
  };
}

/** Organization Detail. A partner that is not on this project is a 404. */
export async function getPartner(organizationId, projectId, partnerId, transaction) {
  const projectPartner = await partnerRepository.findProjectPartnerDetail(
    organizationId,
    projectId,
    partnerId,
    transaction,
  );
  if (!projectPartner) throw new ExpressError('NOT_FOUND');
  return presentPartnerDetail(projectPartner);
}
