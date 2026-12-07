import { commonMessages, ERROR_CODES } from '@construction/shared';
import {
  createMembership,
  createOrganization,
  createProject,
  findBuiltInRole,
} from '../../../backend/src/test/factories.js';
import { checkLook, sizes } from '../../fixtures/checkLook.js';
import { expect, PASSWORD, test } from '../../fixtures/test.js';
import { DashboardPage } from '../../pages/auth/Dashboard.page.js';
import { LoginPage } from '../../pages/auth/Login.page.js';
import { SelectProjectPage } from '../../pages/auth/SelectProject.page.js';

let dashboard;
test.beforeEach(({ page }) => {
  dashboard = new DashboardPage(page);
});

// The project of the Figma frame. Codes look like PRJ-001 (figma.md).
const FIGMA_PROJECT = {
  codeNumber: 1,
  name: 'ABC Residential Tower',
  type: 'residential',
  location: 'Bhopal, Madhya Pradesh',
  status: 'in_progress',
};

/** A Super Administrator of a new organization with one project. */
async function addOwner(addUser, changes) {
  const user = await addUser({ firstName: 'Marcus', lastName: 'Vance', ...changes });
  const organization = await createOrganization(undefined, user);
  const role = await findBuiltInRole(undefined, 'Super Administrator');
  await createMembership(undefined, user, organization, role);
  const project = await createProject(undefined, organization, user, FIGMA_PROJECT);
  return { user, project };
}
async function logIn(page, user) {
  const login = new LoginPage(page);
  await login.open();
  await login.logIn(user.email, PASSWORD);
  await expect(page).toHaveURL('/projects');
}
async function tokenOf(request, user) {
  const login = await request.post('/api/auth/login', {
    data: { email: user.email, password: PASSWORD },
  });
  return { Authorization: `Bearer ${(await login.json()).data.accessToken}` };
}

test('open a project, reload, come back from a saved link, and log out', async ({
  page,
  addUser,
}) => {
  const { user, project } = await addOwner(addUser);
  await logIn(page, user);
  await new SelectProjectPage(page)
    .card('ABC Residential Tower')
    .getByRole('link', { name: 'Open Project' })
    .click();
  const path = `/projects/${project.id}/dashboard`;
  await expect(page).toHaveURL(path);

  const check = async () => {
    await expect(dashboard.projectName).toHaveText('ABC Residential Tower');
    await expect(dashboard.header).toContainText('PRJ-001');
    await expect(dashboard.header).toContainText('Marcus Vance');
    await expect(dashboard.header).toContainText('Super Administrator');
    await expect(dashboard.header.getByText('MV')).toBeVisible();
    await expect(dashboard.nav.getByRole('link')).toHaveText([
      'Dashboard',
      'Project',
      'Project Structure',
    ]);
  };
  await check();
  await page.reload();
  await check();

  await dashboard.logOut();
  await expect(page).toHaveURL('/login');
  // A saved link: log in again and open it.
  await logIn(page, user);
  await page.goto(path);
  await check();
});

test('another organization\'s project and a missing one give the same "not found" page', async ({
  page,
  request,
  addUser,
}) => {
  const { user } = await addOwner(addUser);
  const { project: theirs } = await addOwner(addUser, { firstName: 'Other' });
  await logIn(page, user);
  const headers = await tokenOf(request, user);

  const pages = [];
  for (const id of [theirs.id, 4294967295]) {
    await dashboard.open(id);
    await expect(page.getByRole('heading', { name: 'Project not found' })).toBeVisible();
    await expect(dashboard.alert).toHaveText(ERROR_CODES.NOT_FOUND.message);
    await expect(page.getByText(theirs.name)).toHaveCount(0);
    pages.push(await page.getByRole('main').innerHTML());
    const response = await request.get(`/api/projects/${id}`, { headers });
    expect(response.status()).toBe(404);
    expect(await response.json()).toEqual({
      success: false,
      error: { code: 'NOT_FOUND', message: ERROR_CODES.NOT_FOUND.message },
    });
  }
  expect(pages[0]).toBe(pages[1]);
  await page.getByRole('link', { name: 'Back to projects' }).click();
  await expect(page).toHaveURL('/projects');
});

test('an ID that is not a number: the same shared message on screen and from the API', async ({
  page,
  request,
  addUser,
}) => {
  const { user } = await addOwner(addUser);
  await logIn(page, user);
  const headers = await tokenOf(request, user);
  for (const id of ['abc', '0', '1.5']) {
    await dashboard.open(id);
    await expect(dashboard.alert).toHaveText(commonMessages.id.invalid);
    const response = await request.get(`/api/projects/${id}`, { headers });
    expect(response.status()).toBe(422);
    expect((await response.json()).error.fields).toEqual({ id: [commonMessages.id.invalid] });
  }
});

test('on a small screen the menu opens with a button and closes with Escape', async ({
  page,
  addUser,
}) => {
  const { user, project } = await addOwner(addUser);
  await page.setViewportSize({ width: 375, height: 812 });
  await logIn(page, user);
  await dashboard.open(project.id);
  await expect(dashboard.projectName).toHaveText('ABC Residential Tower');
  await expect(dashboard.sidebar).toBeHidden();

  await dashboard.menuButton.click();
  await expect(dashboard.menu).toBeVisible();
  await expect(dashboard.menu.getByRole('link', { name: 'Dashboard' })).toBeVisible();
  await checkLook(page, 'dashboard-menu', [375, 812], { canScroll: true });
  await page.keyboard.press('Escape');
  await expect(dashboard.menu).toBeHidden();
  await expect(dashboard.menuButton).toBeFocused();

  // Log out also works from the menu.
  await dashboard.menuButton.click();
  await dashboard.logOut(dashboard.menu);
  await expect(page).toHaveURL('/login');
});

test('dashboard looks right at every size', async ({ page, addUser }) => {
  const { user, project } = await addOwner(addUser);
  await logIn(page, user);
  await dashboard.open(project.id);
  await expect(dashboard.projectName).toHaveText('ABC Residential Tower');
  for (const size of sizes(796)) {
    await checkLook(page, 'dashboard', size, { canScroll: true });
  }
});
