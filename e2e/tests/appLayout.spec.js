import {
  createMembership,
  createOrganization,
  createProject,
  findBuiltInRole,
} from '../../backend/src/test/factories.js';
import { expect, PASSWORD, test } from '../fixtures/test.js';
import { DashboardPage } from '../pages/auth/Dashboard.page.js';
import { LoginPage } from '../pages/auth/Login.page.js';

// The shared app layout (feature/app-layout): the sidebar links of the selected project.
test('the sidebar opens Project and Project Structure of the selected project', async ({
  page,
  addUser,
}) => {
  const user = await addUser();
  const organization = await createOrganization(undefined, user);
  const role = await findBuiltInRole(undefined, 'Super Administrator');
  await createMembership(undefined, user, organization, role);
  const project = await createProject(undefined, organization, user, { name: 'Lake View' });

  const login = new LoginPage(page);
  await login.open();
  await login.logIn(user.email, PASSWORD);
  await expect(page).toHaveURL('/projects');

  const dashboard = new DashboardPage(page);
  await dashboard.open(project.id);
  await expect(dashboard.projectName).toHaveText('Lake View');

  await dashboard.nav.getByRole('link', { name: 'Project', exact: true }).click();
  await expect(page).toHaveURL(`/projects/${project.id}`);
  // The project page (project module) is titled with the project's name.
  await expect(page.getByRole('heading', { level: 2, name: 'Lake View' })).toBeVisible();
  await expect(dashboard.nav.getByRole('link', { name: 'Project', exact: true })).toHaveAttribute(
    'aria-current',
    'page',
  );

  await dashboard.nav.getByRole('link', { name: 'Project Structure' }).click();
  await expect(page).toHaveURL(`/projects/${project.id}/structure`);
  await expect(page.getByRole('heading', { level: 2, name: 'Project Structure' })).toBeVisible();
  await expect(dashboard.projectName).toHaveText('Lake View');

  // A saved link opens the page directly, after a reload too.
  await page.reload();
  await expect(page.getByRole('heading', { level: 2, name: 'Project Structure' })).toBeVisible();

  await dashboard.nav.getByRole('link', { name: 'Dashboard' }).click();
  await expect(page).toHaveURL(`/projects/${project.id}/dashboard`);
});
