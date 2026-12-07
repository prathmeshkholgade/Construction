import request from 'supertest';
import { createApp } from '../app.js';
import { ProjectStructure, StructureItem, StructureItemSpecification } from '../models/index.js';
import { signAccessToken } from '../utils/jwt.js';
import { createCommittedUsers } from './committedUsers.js';
import {
  createMembership,
  createOrganization,
  createProject,
  createUser,
  findBuiltInRole,
} from './factories.js';

// Committed fixtures for the Project Structure API tests (the services use their own
// transactions). cleanUp() removes the structures first: their key to projects is RESTRICT.

const app = createApp();

export function createStructureFixtures() {
  const users = createCommittedUsers();
  const projectIds = [];

  const addUser = () =>
    createUser(undefined, {
      email: users.email(),
      firstName: 'Asha',
      lastName: 'Rao',
      phoneCountry: 'IN',
      phoneNumber: '9123456780',
      emailVerifiedAt: new Date(),
      profileCompletedAt: new Date(),
    });
  const tokenOf = (user, organizationId) =>
    signAccessToken({
      userId: user.id,
      organizationId,
      latestExpiry: new Date(Date.now() + 60 * 60 * 1000),
    });

  /** A user of the organization with a built-in role, and their token. */
  async function addMember(organization, roleName) {
    const user = await addUser();
    await createMembership(
      undefined,
      user,
      organization,
      await findBuiltInRole(undefined, roleName),
    );
    return { user, token: tokenOf(user, organization.id) };
  }

  /** An organization with one project; its owner is the Super Administrator. */
  async function addProject(projectOverrides) {
    const owner = await addUser();
    const organization = await createOrganization(undefined, owner);
    await createMembership(
      undefined,
      owner,
      organization,
      await findBuiltInRole(undefined, 'Super Administrator'),
    );
    const project = await createProject(undefined, organization, owner, projectOverrides);
    projectIds.push(project.id);
    return { owner, organization, project, token: tokenOf(owner, organization.id) };
  }

  // Diagnostic (2026-12-07): fixture writes failed twice in full runs with an empty error message
  // and could not be reproduced. Print the MySQL code and message if it happens again.
  const logFailure = (what) => (error) => {
    console.error(
      `Structure fixture ${what} failed:`,
      error.name,
      error.parent?.code,
      error.parent?.errno,
      error.parent?.sqlMessage,
      error.message,
    );
    throw error;
  };

  /** Rows written straight to the database, for reading tests. */
  const addStructure = (project, overrides) =>
    ProjectStructure.create({ projectId: project.id, ...overrides }).catch(
      logFailure('structure insert'),
    );

  async function addItem(structure, parent, overrides = {}) {
    const siblings = await StructureItem.count({
      where: { projectStructureId: structure.id, parentId: parent?.id ?? null },
    });
    const number = siblings + 1;
    return StructureItem.create({
      projectStructureId: structure.id,
      parentId: parent?.id ?? null,
      level: parent ? parent.level + 1 : 1,
      sequenceNumber: number,
      position: number,
      itemType: 'Tower',
      name: `Tower ${number}`,
      code: `T-${number}`,
      ...overrides,
    }).catch(logFailure('item insert'));
  }

  const addSpecifications = (item, list) =>
    StructureItemSpecification.bulkCreate(
      list.map(([name, value], index) => ({
        structureItemId: item.id,
        position: index + 1,
        name,
        value,
      })),
    ).catch(logFailure('specification insert'));

  /** supertest with the token: api(token).get(path). Paths start after /structure. */
  const api = (token) => {
    const call =
      (method) =>
      (projectId, path = '') =>
        request(app)
          [method](`/api/projects/${projectId}/structure${path}`)
          .set('Authorization', `Bearer ${token}`);
    return {
      get: call('get'),
      post: call('post'),
      put: call('put'),
      patch: call('patch'),
      delete: call('delete'),
    };
  };

  async function cleanUp() {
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
    await users.cleanUp();
  }

  return { addMember, addProject, addStructure, addItem, addSpecifications, api, cleanUp };
}
