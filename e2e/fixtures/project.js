import {
  createMembership,
  createOrganization,
  createProject,
  findBuiltInRole,
} from '../../backend/src/test/factories.js';
import { LoginPage } from '../pages/auth/Login.page.js';
import { expect, PASSWORD } from './test.js';

// The project of the Figma frames "Project detail" (2019:34598 filled, 2019:34387 empty).
export const FIGMA_PROJECT = {
  codeNumber: 1,
  name: 'ABC Residential Tower',
  type: 'residential',
  location: 'Bhopal, Madhya Pradesh',
  value: '250000000.00',
  startDate: '2026-10-01',
  expectedCompletionDate: '2028-09-30',
  status: 'in_progress',
  clientName: 'ABC Enterprise',
  projectManagerName: 'Rahul Sharma',
  executionStage: 'substructure_works',
  description:
    'Construction of a multi-storey residential development including residential towers, common facilities, parking, and supporting infrastructure.',
};

/** A Super Administrator of a new organization with the Figma project. */
export async function addOwner(addUser, projectChanges) {
  const user = await addUser({ firstName: 'Marcus', lastName: 'Vance' });
  const organization = await createOrganization(undefined, user);
  const role = await findBuiltInRole(undefined, 'Super Administrator');
  await createMembership(undefined, user, organization, role);
  const project = await createProject(undefined, organization, user, {
    ...FIGMA_PROJECT,
    ...projectChanges,
  });
  return { user, organization, project };
}

/** Logs in and opens the project page. */
export async function openProject(page, user, project) {
  const login = new LoginPage(page);
  await login.open();
  await login.logIn(user.email, PASSWORD);
  await expect(page).toHaveURL('/projects');
  await page.goto(`/projects/${project.id}`);
  await expect(
    page.getByRole('heading', { level: 2, name: 'ABC Residential Tower' }),
  ).toBeVisible();
}
