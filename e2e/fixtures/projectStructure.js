import { ProjectStructure, StructureItem } from '../../backend/src/models/index.js';
import {
  createMembership,
  createOrganization,
  createProject,
  findBuiltInRole,
} from '../../backend/src/test/factories.js';
import { test as base } from './test.js';

export { expect, PASSWORD } from './test.js';

/**
 * Project Structure fixtures. The structures of the test's projects are removed before the users
 * (their key to projects is RESTRICT, so users.cleanUp() could not remove those projects).
 */
export const test = base.extend({
  /**
   * addProject(overrides): an organization whose owner (Super Administrator) has one project.
   * addProject(overrides, { owner, organization }): one more project there.
   */
  addProject: async ({ addUser }, use) => {
    const projectIds = [];
    await use(async (overrides, existing) => {
      if (existing) {
        const project = await createProject(undefined, existing.organization, existing.owner, {
          codeNumber: projectIds.length + 1,
          ...overrides,
        });
        projectIds.push(project.id);
        return { ...existing, project };
      }
      const owner = await addUser();
      const organization = await createOrganization(undefined, owner);
      await createMembership(
        undefined,
        owner,
        organization,
        await findBuiltInRole(undefined, 'Super Administrator'),
      );
      const project = await createProject(undefined, organization, owner, overrides);
      projectIds.push(project.id);
      return { owner, organization, project };
    });

    const structures = await ProjectStructure.findAll({
      attributes: ['id'],
      where: { projectId: projectIds },
    });
    for (const { id } of structures) {
      // Children first: the key to the parent is RESTRICT. Specifications go by CASCADE.
      for (const level of [3, 2, 1]) {
        await StructureItem.destroy({ where: { projectStructureId: id, level } });
      }
      await ProjectStructure.destroy({ where: { id } });
    }
  },

  /** addMember(organization, roleName): a user of the organization with a built-in role. */
  addMember: async ({ addUser }, use) => {
    await use(async (organization, roleName) => {
      const user = await addUser();
      await createMembership(
        undefined,
        user,
        organization,
        await findBuiltInRole(undefined, roleName),
      );
      return user;
    });
  },

  /**
   * addStructure(project, owner, { published, items }): rows written straight to the database.
   * items: [itemType, name, code, children?] trees.
   */
  addStructure: async ({ database: _database }, use) => {
    await use(async (project, owner, { published = false, items = [] } = {}) => {
      const structure = await ProjectStructure.create({
        projectId: project.id,
        ...(published && {
          status: 'published',
          publishedAt: new Date(),
          publishedByUserId: owner.id,
        }),
      });
      const add = async (list, parent) => {
        let number = 0;
        for (const [itemType, name, code, children = []] of list) {
          number += 1;
          const item = await StructureItem.create({
            projectStructureId: structure.id,
            parentId: parent?.id ?? null,
            level: parent ? parent.level + 1 : 1,
            sequenceNumber: number,
            position: number,
            itemType,
            name,
            code,
          });
          await add(children, item);
        }
      };
      await add(items);
      return structure;
    });
  },
});
