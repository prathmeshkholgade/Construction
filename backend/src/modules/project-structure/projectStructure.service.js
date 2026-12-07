import {
  formatWbsId,
  generatedItem,
  generateTotal,
  PERMISSIONS,
  PROJECT_STRUCTURE_LIMITS,
  projectStructureMessages as m,
  STRUCTURE_MAX_LEVEL,
} from '@construction/shared';
import { UniqueConstraintError } from 'sequelize';
import { ExpressError } from '../../utils/ExpressError.js';
import { inTransaction } from '../../utils/inTransaction.js';
import { formatProjectCode } from '../../utils/publicIds.js';
import * as repository from './projectStructure.repository.js';

// Project Structure module: business rules (docs/modules/project-structure/README.md).

const canManage = (auth) => auth.permissions.includes(PERMISSIONS.projectStructureManage);

/** The project of the active organization, or 404 (DEC-002, DEC-012). */
export async function loadProject(organizationId, projectId, transaction) {
  const project = await repository.findProject(organizationId, projectId, transaction);
  if (!project) throw new ExpressError('NOT_FOUND');
  return project;
}

/**
 * Items in tree order (parents first, siblings in order), each with its WBS ID, from rows grouped
 * by parent. byParent keys are parent ids, 0 for level 1.
 */
export function presentItems(projectCode, rows, specificationRows) {
  const specifications = new Map();
  for (const { structureItemId, name, value } of specificationRows) {
    if (!specifications.has(structureItemId)) specifications.set(structureItemId, []);
    specifications.get(structureItemId).push({ name, value });
  }
  const byParent = new Map();
  for (const row of rows) {
    const key = row.parentId ?? 0;
    if (!byParent.has(key)) byParent.set(key, []);
    byParent.get(key).push(row);
  }

  const items = [];
  const visit = (parentKey, numbers) => {
    for (const row of byParent.get(parentKey) ?? []) {
      const path = [...numbers, row.sequenceNumber];
      items.push({
        id: row.id,
        parentId: row.parentId,
        level: row.level,
        sequenceNumber: row.sequenceNumber,
        wbsId: formatWbsId(projectCode, path),
        itemType: row.itemType,
        name: row.name,
        code: row.code,
        specifications: specifications.get(row.id) ?? [],
      });
      visit(row.id, path);
    }
  };
  visit(0, []);
  return items;
}

/** The Structure object of the contract. A project without a structure is an empty draft. */
export function presentStructure(project, structure, items) {
  const projectCode = formatProjectCode(project.codeNumber);
  return {
    projectId: project.id,
    projectName: project.name,
    projectCode,
    wbsId: formatWbsId(projectCode),
    status: structure?.status ?? 'draft',
    publishedAt: structure?.publishedAt ?? null,
    itemCount: items.length,
    levelCount: items.reduce((deepest, { level }) => Math.max(deepest, level), 0),
    items,
  };
}

/** The tree with its items read now, inside the caller's transaction if there is one. */
export async function readStructure(project, structure, transaction) {
  if (!structure) return presentStructure(project, null, []);
  const [rows, specificationRows] = await Promise.all([
    repository.findItems(structure.id, transaction),
    repository.findSpecifications(structure.id, transaction),
  ]);
  const items = presentItems(formatProjectCode(project.codeNumber), rows, specificationRows);
  return presentStructure(project, structure, items);
}

/**
 * GET: everyone with projects.view. A draft shows its items only to users who can manage the
 * structure; the others see it without items (README, "The structure").
 */
export async function getStructure(auth, projectId) {
  const project = await loadProject(auth.organizationId, projectId);
  const structure = await repository.findStructure(project.id);
  if (structure?.status === 'draft' && !canManage(auth)) {
    return presentStructure(project, structure, []);
  }
  return readStructure(project, structure);
}

// --- Writes ----------------------------------------------------------------------------------

const conflict = (message) => new ExpressError('CONFLICT', { message });
const fieldError = (field, message) =>
  new ExpressError('VALIDATION_ERROR', { fields: { [field]: [message] } });

/** The name of the unique key a duplicate hit, such as uq_structure_items_..._code. */
const duplicateKey = (error) =>
  error instanceof UniqueConstraintError
    ? (/for key '(?:[^.']+\.)?([^']+)'/.exec(error.parent?.sqlMessage ?? '')?.[1] ?? null)
    : null;

/** Case and accents removed, close to utf8mb4_unicode_ci, to find which row repeats a name. */
const comparable = (text) =>
  text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim();

/**
 * A duplicate specification name that Joi let through (the database compares a little
 * differently): 422 on the first row that repeats an earlier one, or on the last row.
 */
function specificationNameTaken(specifications) {
  const seen = new Set();
  let index = specifications.findIndex(({ name }) => {
    const key = comparable(name);
    if (seen.has(key)) return true;
    seen.add(key);
    return false;
  });
  if (index === -1) index = specifications.length - 1;
  return fieldError(`specifications.${index}.name`, m.specificationName.taken);
}

/** Saves the rows of an item; a duplicate name becomes a field error, not a retry. */
async function saveSpecifications(itemId, specifications, transaction) {
  if (specifications.length === 0) return;
  try {
    await repository.createSpecifications(itemId, specifications, transaction);
  } catch (error) {
    if (duplicateKey(error) === 'uq_structure_item_specifications_structure_item_id_name') {
      throw specificationNameTaken(specifications);
    }
    throw error;
  }
}

/**
 * Runs work under the project's structure lock, in one transaction (db.md, "How the rules
 * work"): the project of the organization (404), then the structure row FOR UPDATE. With
 * create, a project without a structure gets one; two first writes at once collide on
 * uq_project_structures_project_id and the whole transaction is repeated, finding the row.
 */
export function withStructureLock(auth, projectId, { create = false } = {}, work) {
  return inTransaction(
    async (transaction) => {
      const project = await loadProject(auth.organizationId, projectId, transaction);
      let structure = await repository.lockStructure(project.id, transaction);
      if (!structure && create)
        structure = await repository.createStructure(project.id, transaction);
      return work({ project, structure, transaction });
    },
    { retryDuplicates: true },
  );
}

/** Sequence numbers from level 1 down to the item, for its WBS ID. */
async function sequencePath(structureId, item, transaction) {
  const path = [item.sequenceNumber];
  let parentId = item.parentId;
  while (parentId) {
    const parent = await repository.findItem(structureId, parentId, transaction);
    path.unshift(parent.sequenceNumber);
    parentId = parent.parentId;
  }
  return path;
}

/** The Item object of the contract, read inside the transaction that wrote it. */
async function presentOneItem(project, structureId, item, specifications, transaction) {
  return {
    id: item.id,
    parentId: item.parentId,
    level: item.level,
    sequenceNumber: item.sequenceNumber,
    wbsId: formatWbsId(
      formatProjectCode(project.codeNumber),
      await sequencePath(structureId, item, transaction),
    ),
    itemType: item.itemType,
    name: item.name,
    code: item.code,
    specifications: specifications.map(({ name, value }) => ({ name, value })),
  };
}

/** The parent of a new item (404 if it is not in this structure; 409 below level 3), or null. */
async function loadParent(structure, parentId, transaction) {
  if (parentId === null) return null;
  const parent = await repository.findItem(structure.id, parentId, transaction);
  if (!parent) throw new ExpressError('NOT_FOUND');
  if (parent.level >= STRUCTURE_MAX_LEVEL) throw conflict(m.tooDeep);
  return parent;
}

/**
 * Adds one item (README, "Structure items"; db.md, "Add one item"): last among its siblings,
 * with the next sequence number of its parent (or of the structure), never reused (DEC-032).
 * The first item creates the structure as a draft.
 */
export function createItem(auth, projectId, { parentId, itemType, name, code, specifications }) {
  return withStructureLock(
    auth,
    projectId,
    { create: true },
    async ({ project, structure, transaction }) => {
      const count = await repository.countItems(structure.id, transaction);
      if (count >= PROJECT_STRUCTURE_LIMITS.maxItemsPerProject) throw conflict(m.tooManyItems);
      const parent = await loadParent(structure, parentId, transaction);
      if (await repository.findSiblingByCode(structure.id, parentId, code, transaction)) {
        throw fieldError('code', m.code.taken);
      }

      const holder = parent ?? structure;
      const sequenceNumber = holder.lastChildNumber + 1;
      await repository.saveLastChildNumber(holder, sequenceNumber, transaction);
      const position = (await repository.findLastPosition(structure.id, parentId, transaction)) + 1;
      let item;
      try {
        item = await repository.createItem(
          {
            projectStructureId: structure.id,
            parentId,
            level: parent ? parent.level + 1 : 1,
            sequenceNumber,
            position,
            itemType,
            name,
            code,
          },
          transaction,
        );
      } catch (error) {
        // Only reachable if the check above and the key compare differently.
        if (duplicateKey(error) === 'uq_structure_items_project_structure_id_scope_id_code') {
          throw fieldError('code', m.code.taken);
        }
        throw error;
      }
      await saveSpecifications(item.id, specifications, transaction);
      return presentOneItem(project, structure.id, item, specifications, transaction);
    },
  );
}

/**
 * Generate (README, "Generate"; db.md, "Generate"; DEC-033): up to three levels below the root or
 * an item, the quantity per parent, all in one transaction or nothing. The first level continues
 * its parent's counter and goes after the existing siblings; deeper levels sit under new parents
 * and start at 1. Each level is one multi-row INSERT, and its ids are read back, never computed.
 */
export function generate(auth, projectId, { parentId, levels }) {
  return withStructureLock(
    auth,
    projectId,
    { create: true },
    async ({ project, structure, transaction }) => {
      let parent = null;
      if (parentId !== null) {
        parent = await repository.findItem(structure.id, parentId, transaction);
        if (!parent) throw new ExpressError('NOT_FOUND');
      }
      const firstLevel = parent ? parent.level + 1 : 1;
      if (firstLevel + levels.length - 1 > STRUCTURE_MAX_LEVEL) throw conflict(m.tooDeep);
      const count = await repository.countItems(structure.id, transaction);
      if (count + generateTotal(levels) > PROJECT_STRUCTURE_LIMITS.maxItemsPerProject) {
        throw conflict(m.tooManyItems);
      }

      // Only the first level has existing siblings; deeper levels are under new parents.
      const firstCodes = Array.from(
        { length: levels[0].quantity },
        (_, i) => generatedItem(levels[0], i).code,
      );
      const taken = await repository.findSiblingCodes(
        structure.id,
        parentId,
        firstCodes,
        transaction,
      );
      if (taken.length > 0) {
        const takenKeys = new Set(taken.map(comparable));
        throw conflict(m.codesTaken(firstCodes.filter((code) => takenKeys.has(comparable(code)))));
      }

      const holder = parent ?? structure;
      const firstNumber = holder.lastChildNumber + 1;
      await repository.saveLastChildNumber(
        holder,
        holder.lastChildNumber + levels[0].quantity,
        transaction,
      );
      const firstPosition =
        (await repository.findLastPosition(structure.id, parentId, transaction)) + 1;

      // parents: [{ id, sequenceNumber }] of the level above, in order; [null] for the first level.
      let parents = [parentId];
      for (const [depth, level] of levels.entries()) {
        const isFirst = depth === 0;
        const childQuantity = levels[depth + 1]?.quantity ?? 0;
        const rows = parents.flatMap((pid) =>
          Array.from({ length: level.quantity }, (_, i) => ({
            projectStructureId: structure.id,
            parentId: pid,
            level: firstLevel + depth,
            sequenceNumber: (isFirst ? firstNumber : 1) + i,
            position: (isFirst ? firstPosition : 1) + i,
            ...generatedItem(level, i),
            // The counter of a new parent is its children's quantity, so no UPDATE is needed.
            lastChildNumber: childQuantity,
          })),
        );
        await repository.createItems(rows, transaction);
        if (childQuantity === 0) break;
        const created = await repository.findChildren(
          structure.id,
          parents,
          isFirst ? firstNumber : 1,
          transaction,
        );
        // In the order of their parents, then by number, so the next level follows the tree.
        const order = new Map(parents.map((pid, index) => [pid, index]));
        created.sort(
          (a, b) =>
            order.get(a.parentId) - order.get(b.parentId) || a.sequenceNumber - b.sequenceNumber,
        );
        parents = created.map(({ id }) => id);
      }
      return readStructure(project, structure, transaction);
    },
  );
}

/** The item of this structure, or 404 (also when the project has no structure yet). */
async function loadItem(structure, itemId, transaction) {
  const item = structure && (await repository.findItem(structure.id, itemId, transaction));
  if (!item) throw new ExpressError('NOT_FOUND');
  return item;
}

/**
 * Deletes an item, everything below it and their specifications (README, "Delete"; DEC-034).
 * Counters are not touched, so the numbers are never given again. Returns what was removed,
 * counted per level and item type, by level and then item type A to Z.
 */
export function deleteItem(auth, projectId, itemId) {
  return withStructureLock(auth, projectId, {}, async ({ structure, transaction }) => {
    const item = await loadItem(structure, itemId, transaction);
    const branch = await repository.findBranch(structure.id, item, transaction);
    await repository.deleteItems(
      structure.id,
      branch.map(({ id }) => id),
      transaction,
    );
    const counts = new Map();
    for (const { level, itemType } of branch) {
      const key = `${level} ${itemType}`;
      counts.set(key, { level, itemType, count: (counts.get(key)?.count ?? 0) + 1 });
    }
    return {
      total: branch.length,
      byLevel: [...counts.values()].sort(
        (a, b) => a.level - b.level || a.itemType.localeCompare(b.itemType),
      ),
    };
  });
}

/** 422 on code when another sibling (not the item itself) uses it, ignoring case and accents. */
async function assertCodeFree(structure, parentId, code, itemId, transaction) {
  const sibling = await repository.findSiblingByCode(structure.id, parentId, code, transaction);
  if (sibling && sibling.id !== itemId) throw fieldError('code', m.code.taken);
}

/** Changes item type, name and code. The level, place, number and WBS ID stay. */
export function updateItem(auth, projectId, itemId, { itemType, name, code }) {
  return withStructureLock(auth, projectId, {}, async ({ project, structure, transaction }) => {
    const item = await loadItem(structure, itemId, transaction);
    await assertCodeFree(structure, item.parentId, code, item.id, transaction);
    try {
      await repository.updateItem(item, { itemType, name, code }, transaction);
    } catch (error) {
      if (duplicateKey(error) === 'uq_structure_items_project_structure_id_scope_id_code') {
        throw fieldError('code', m.code.taken);
      }
      throw error;
    }
    const specifications = await repository.findItemSpecifications(item.id, transaction);
    return presentOneItem(project, structure.id, item, specifications, transaction);
  });
}

/**
 * Saves the whole list of an item's specifications (README, "Specifications"; DEC-038): the old
 * rows are deleted and the new ones inserted with positions 1 … n, so no row has to swap a name
 * or a place with another. An empty list removes them all.
 */
export function saveItemSpecifications(auth, projectId, itemId, { specifications }) {
  return withStructureLock(auth, projectId, {}, async ({ project, structure, transaction }) => {
    const item = await loadItem(structure, itemId, transaction);
    await repository.deleteSpecifications(item.id, transaction);
    await saveSpecifications(item.id, specifications, transaction);
    return presentOneItem(project, structure.id, item, specifications, transaction);
  });
}

/**
 * Moves an item to another place among its siblings (README, "Reorder"): position is its place
 * after the move, 1 = first. The siblings get positions 1 … n again, which also closes the gaps
 * left by deletes. The same place again changes nothing. Numbers and WBS IDs never change.
 */
export function moveItem(auth, projectId, itemId, { position }) {
  return withStructureLock(auth, projectId, {}, async ({ structure, transaction }) => {
    const item = await loadItem(structure, itemId, transaction);
    const ids = await repository.findSiblingIds(structure.id, item.parentId, transaction);
    if (position > ids.length) throw fieldError('position', m.positionOutOfRange);
    const from = ids.indexOf(item.id);
    if (from !== position - 1) {
      ids.splice(from, 1);
      ids.splice(position - 1, 0, item.id);
      await repository.savePositions(structure.id, ids, transaction);
    }
    return { parentId: item.parentId, itemIds: ids };
  });
}

/**
 * Publishes the draft (README, "The structure"; DEC-035): records who and when, once. Already
 * published: 200 with the current structure and nothing changes (product owner, 2026-12-07).
 * A structure without items cannot be published.
 */
export function publish(auth, projectId) {
  return withStructureLock(auth, projectId, {}, async ({ project, structure, transaction }) => {
    if (structure?.status === 'published') return readStructure(project, structure, transaction);
    const count = structure ? await repository.countItems(structure.id, transaction) : 0;
    if (count === 0) throw conflict(m.publishEmpty);
    await repository.publishStructure(structure, auth.user.id, transaction);
    return readStructure(project, structure, transaction);
  });
}
