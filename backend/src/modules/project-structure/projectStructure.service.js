import { formatWbsId, PERMISSIONS } from '@construction/shared';
import { ExpressError } from '../../utils/ExpressError.js';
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
