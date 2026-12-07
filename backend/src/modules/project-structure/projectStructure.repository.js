import {
  Project,
  ProjectStructure,
  StructureItem,
  StructureItemSpecification,
} from '../../models/index.js';

// Every Sequelize call of the Project Structure module (docs/modules/project-structure/db.md,
// "Queries and the indexes they use"). Every query is scoped: the project by id and organization,
// the structure by project, the items by structure.

/** A project of another organization is not found, the same as one that does not exist. */
export function findProject(organizationId, projectId, transaction) {
  return Project.findOne({
    attributes: ['id', 'name', 'codeNumber'],
    where: { id: projectId, organizationId },
    transaction,
  });
}

export function findStructure(projectId, transaction) {
  return ProjectStructure.findOne({ where: { projectId }, transaction });
}

/** The whole tree, grouped by parent and in sibling order (idx_..._scope_id_position). */
export function findItems(projectStructureId, transaction) {
  return StructureItem.findAll({
    attributes: ['id', 'parentId', 'level', 'sequenceNumber', 'itemType', 'name', 'code'],
    where: { projectStructureId },
    order: [
      [StructureItem.sequelize.col('scope_id'), 'ASC'],
      ['position', 'ASC'],
      ['id', 'ASC'],
    ],
    raw: true,
    transaction,
  });
}

/** Specifications of every item of the structure, in their order. */
export function findSpecifications(projectStructureId, transaction) {
  return StructureItemSpecification.findAll({
    attributes: ['structureItemId', 'name', 'value'],
    include: [{ association: 'item', attributes: [], where: { projectStructureId } }],
    order: [
      ['structureItemId', 'ASC'],
      ['position', 'ASC'],
    ],
    raw: true,
    transaction,
  });
}
