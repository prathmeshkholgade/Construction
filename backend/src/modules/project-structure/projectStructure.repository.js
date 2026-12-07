import { Op } from 'sequelize';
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

/** Codes among the siblings that equal one of codes, ignoring case and accents. */
export async function findSiblingCodes(projectStructureId, parentId, codes, transaction) {
  const rows = await StructureItem.findAll({
    attributes: ['code'],
    where: { projectStructureId, parentId, code: codes },
    raw: true,
    transaction,
  });
  return rows.map(({ code }) => code);
}

/** One multi-row INSERT. The ids it returns are not used (db.md, "Generate", step 5). */
export function createItems(rows, transaction) {
  return StructureItem.bulkCreate(rows, { transaction });
}

/** The new items of one Generate level, read back by parent and sequence number. */
export function findChildren(projectStructureId, parentIds, minSequenceNumber, transaction) {
  return StructureItem.findAll({
    attributes: ['id', 'parentId', 'sequenceNumber'],
    where: {
      projectStructureId,
      // One parent may be null (level 1): IN (NULL) would match nothing.
      parentId: parentIds.length === 1 ? parentIds[0] : parentIds,
      sequenceNumber: { [Op.gte]: minSequenceNumber },
    },
    order: [
      ['parentId', 'ASC'],
      ['sequenceNumber', 'ASC'],
    ],
    raw: true,
    transaction,
  });
}

/** The item and everything below it (at most two levels down): id, level and item type. */
export async function findBranch(projectStructureId, item, transaction) {
  const attributes = ['id', 'level', 'itemType'];
  const children = await StructureItem.findAll({
    attributes,
    where: { projectStructureId, parentId: item.id },
    raw: true,
    transaction,
  });
  const grandchildren = children.length
    ? await StructureItem.findAll({
        attributes,
        where: { projectStructureId, parentId: children.map(({ id }) => id) },
        raw: true,
        transaction,
      })
    : [];
  return [
    { id: item.id, level: item.level, itemType: item.itemType },
    ...children,
    ...grandchildren,
  ];
}

/**
 * Deletes the rows deepest first in one statement: InnoDB checks the RESTRICT key to the parent
 * row by row (db.md, rule 4). Specifications go by CASCADE.
 */
export function deleteItems(projectStructureId, ids, transaction) {
  return StructureItem.sequelize.query(
    'DELETE FROM structure_items WHERE project_structure_id = :projectStructureId AND id IN (:ids) ORDER BY level DESC',
    { replacements: { projectStructureId, ids }, transaction },
  );
}

export function findItemSpecifications(structureItemId, transaction) {
  return StructureItemSpecification.findAll({
    attributes: ['name', 'value'],
    where: { structureItemId },
    order: [['position', 'ASC']],
    raw: true,
    transaction,
  });
}

export function updateItem(item, changes, transaction) {
  return item.update(changes, { transaction });
}

export function deleteSpecifications(structureItemId, transaction) {
  return StructureItemSpecification.destroy({ where: { structureItemId }, transaction });
}

/** The ids of an item's siblings (itself included), in their order. */
export async function findSiblingIds(projectStructureId, parentId, transaction) {
  const rows = await StructureItem.findAll({
    attributes: ['id'],
    where: { projectStructureId, parentId },
    order: [
      ['position', 'ASC'],
      ['id', 'ASC'],
    ],
    raw: true,
    transaction,
  });
  return rows.map(({ id }) => id);
}

/** Positions 1 … n in the order of ids, in one statement (db.md, rule 2). */
export function savePositions(projectStructureId, ids, transaction) {
  const cases = ids.map(() => 'WHEN ? THEN ?').join(' ');
  return StructureItem.sequelize.query(
    `UPDATE structure_items SET position = CASE id ${cases} END, updated_at = NOW()
     WHERE project_structure_id = ? AND id IN (?)`,
    {
      replacements: [...ids.flatMap((id, index) => [id, index + 1]), projectStructureId, ids],
      transaction,
    },
  );
}

export function publishStructure(structure, userId, transaction) {
  return structure.update(
    { status: 'published', publishedAt: new Date(), publishedByUserId: userId },
    { transaction },
  );
}
