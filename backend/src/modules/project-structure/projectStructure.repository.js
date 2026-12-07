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

// --- Writes. Every write runs under the structure lock (db.md, "One lock per project structure").

/** The lock every write takes first. Under READ COMMITTED a missing row locks nothing. */
export function lockStructure(projectId, transaction) {
  return ProjectStructure.findOne({
    where: { projectId },
    lock: transaction.LOCK.UPDATE,
    transaction,
  });
}

/** Two first items at once: the second insert fails on uq_project_structures_project_id. */
export function createStructure(projectId, transaction) {
  return ProjectStructure.create({ projectId }, { transaction });
}

export function countItems(projectStructureId, transaction) {
  return StructureItem.count({ where: { projectStructureId }, transaction });
}

/** One item of this structure, or null (an id of another structure is not found). */
export function findItem(projectStructureId, id, transaction) {
  return StructureItem.findOne({ where: { id, projectStructureId }, transaction });
}

/** Ignoring case and accents, like the UNIQUE key (utf8mb4_unicode_ci). */
export function findSiblingByCode(projectStructureId, parentId, code, transaction) {
  return StructureItem.findOne({
    attributes: ['id'],
    where: { projectStructureId, parentId, code },
    transaction,
  });
}

/** 0 without siblings. Gaps after a delete stay, so this is not the sibling count. */
export async function findLastPosition(projectStructureId, parentId, transaction) {
  return (
    (await StructureItem.max('position', {
      where: { projectStructureId, parentId },
      transaction,
    })) ?? 0
  );
}

/** Raises the "last number used" of the parent item, or of the structure for level 1. */
export function saveLastChildNumber(holder, lastChildNumber, transaction) {
  return holder.update({ lastChildNumber }, { transaction });
}

export function createItem(item, transaction) {
  return StructureItem.create(item, { transaction });
}

/** Positions 1 … n in the order given. */
export function createSpecifications(structureItemId, specifications, transaction) {
  return StructureItemSpecification.bulkCreate(
    specifications.map(({ name, value }, index) => ({
      structureItemId,
      position: index + 1,
      name,
      value,
    })),
    { transaction },
  );
}
