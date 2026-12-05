import { CLOSED_PROJECT_STATUSES } from '@construction/shared';
import { Op } from 'sequelize';
import { Project } from '../../models/index.js';

/** Newest first: the code number grows with each project (uq_projects_organization_id_code_number). */
export function findPage(organizationId, { offset, limit }) {
  return Project.findAndCountAll({
    where: { organizationId },
    order: [['codeNumber', 'DESC']],
    offset,
    limit,
  });
}

export function countActive(organizationId) {
  return Project.count({
    where: { organizationId, status: { [Op.notIn]: CLOSED_PROJECT_STATUSES } },
  });
}
