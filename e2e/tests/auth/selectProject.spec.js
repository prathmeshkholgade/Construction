import { commonMessages, ERROR_CODES } from '@construction/shared';
import {
  createMembership,
  createOrganization,
  createProject,
  findBuiltInRole,
} from '../../../backend/src/test/factories.js';
import { checkLook, sizes } from '../../fixtures/checkLook.js';
import { expect, PASSWORD, test } from '../../fixtures/test.js';
import { LoginPage } from '../../pages/auth/Login.page.js';
import { SelectProjectPage } from '../../pages/auth/SelectProject.page.js';

const PATH = '/projects';
let projectsPage;
test.beforeEach(({ page }) => {
  projectsPage = new SelectProjectPage(page);
});

// The three projects of the Figma frame.
const FIGMA_PROJECTS = [
  {
    codeNumber: 1,
    name: 'ABC Residential Tower',
    type: 'residential',
    location: 'Bhopal, Madhya Pradesh',
    status: 'in_progress',
    progressPercent: 65,
  },
  {
    codeNumber: 2,
    name: 'Commercial Complex',
    type: 'commercial',
    location: 'Indore, Madhya Pradesh',
    status: 'planning',
    progressPercent: 15,
  },
  {
    codeNumber: 3,
    name: 'Industrial Warehouse',
    type: 'industrial',
    location: 'Pune, Maharashtra',
    status: 'in_progress',
    progressPercent: 42,
  },
];

/** A user who belongs to a new organization with `roleName`, and its projects. */
async function addMember(addUser, roleName, projects = FIGMA_PROJECTS) {
  const user = await addUser({ firstName: 'Shivam' });
  const organization = await createOrganization(undefined, user);
  await createMembership(undefined, user, organization, await findBuiltInRole(undefined, roleName));
  const saved = [];
  for (const changes of projects) {
    saved.push(await createProject(undefined, organization, user, changes));
  }
  return { user, organization, projects: saved };
}
async function logIn(page, user) {
  const login = new LoginPage(page);
  await login.open();
  await login.logIn(user.email, PASSWORD);
  await expect(page).toHaveURL(PATH);
}

test('log in, see the projects of the own organization only, and open one', async ({
  page,
  addUser,
}) => {
  const { user, projects } = await addMember(addUser, 'Super Administrator');
  await addMember(addUser, 'Super Administrator', [{ codeNumber: 1, name: 'Somebody Else' }]);
  await logIn(page, user);

  await expect(projectsPage.cards).toHaveCount(3);
  await expect(projectsPage.cards.getByRole('heading')).toHaveText([
    'Industrial Warehouse',
    'Commercial Complex',
    'ABC Residential Tower',
  ]);
  await expect(page.getByText('Somebody Else')).toHaveCount(0);
  await expect(projectsPage.activeCount).toHaveText('3 Active Projects');
  const tower = projectsPage.card('ABC Residential Tower');
  await expect(tower).toContainText('PRJ-001');
  await expect(tower).toContainText('Residential');
  await expect(tower).toContainText('In Progress');
  await expect(tower).toContainText('65% Progress');
  await expect(projectsPage.createProjectLink).toBeVisible();

  await tower.getByRole('link', { name: 'Open Project' }).click();
  await expect(page).toHaveURL(`/projects/${projects[0].id}/dashboard`);
});

test('a Member sees the projects without "Create Project"', async ({ page, addUser }) => {
  const { user } = await addMember(addUser, 'Member');
  await logIn(page, user);
  await expect(projectsPage.cards).toHaveCount(3);
  await expect(projectsPage.createProjectLink).toHaveCount(0);
});

test('empty organization, and paging past 20', async ({ page, addUser }) => {
  const empty = await addMember(addUser, 'Super Administrator', []);
  await logIn(page, empty.user);
  await expect(page.getByRole('heading', { name: 'No projects yet' })).toBeVisible();
  await expect(projectsPage.activeCount).toHaveText('0 Active Projects');
  await page.getByRole('button', { name: 'Log out' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Log out' }).click();

  const many = Array.from({ length: 21 }, (_, i) => ({
    codeNumber: i + 1,
    name: `Project ${i + 1}`,
    status: i === 0 ? 'completed' : 'planning',
  }));
  const { user } = await addMember(addUser, 'Member', many);
  await logIn(page, user);
  await expect(projectsPage.cards).toHaveCount(20);
  await expect(projectsPage.activeCount).toHaveText('20 Active Projects');
  await expect(projectsPage.pages).toContainText('Page 1 of 2');
  await projectsPage.pages.getByRole('button', { name: 'Next' }).click();
  await expect(page).toHaveURL(`${PATH}?page=2`);
  await expect(projectsPage.cards.getByRole('heading')).toHaveText(['Project 1']);
});

test('a page that is not allowed: the same shared message on screen and from the API', async ({
  page,
  request,
  addUser,
}) => {
  const { user } = await addMember(addUser, 'Member');
  await logIn(page, user);
  const login = await request.post('/api/auth/login', {
    data: { email: user.email, password: PASSWORD },
  });
  const headers = { Authorization: `Bearer ${(await login.json()).data.accessToken}` };

  for (const [query, field, message] of [
    ['page=0', 'page', commonMessages.page.invalid],
    ['pageSize=101', 'pageSize', commonMessages.pageSize.invalid],
  ]) {
    await page.goto(`${PATH}?${query}`);
    await expect(page.getByRole('alert')).toContainText(message);
    const response = await request.get(`/api/projects?${query}`, { headers });
    expect(response.status()).toBe(422);
    expect(await response.json()).toEqual({
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: ERROR_CODES.VALIDATION_ERROR.message,
        fields: { [field]: [message] },
      },
    });
  }
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page).toHaveURL(PATH);
  await expect(projectsPage.cards).toHaveCount(3);
});

test('select project looks right at every size', async ({ page, addUser }) => {
  // The newest is listed first, so ABC gets the highest code to keep the order of Figma; the
  // codes then read PRJ-003 to PRJ-001 from the top.
  const inFigmaOrder = FIGMA_PROJECTS.map((project, i) => ({ ...project, codeNumber: 3 - i }));
  const { user } = await addMember(addUser, 'Super Administrator', inFigmaOrder);
  await logIn(page, user);
  await expect(projectsPage.cards).toHaveCount(3);
  for (const size of sizes(780)) {
    await checkLook(page, 'select-project', size, { canScroll: true });
  }
});
