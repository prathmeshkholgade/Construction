import { ERROR_CODES, projectMessages as pm } from '@construction/shared';
import { Project } from '../../../backend/src/models/index.js';
import {
  createMembership,
  createOrganization,
  findBuiltInRole,
} from '../../../backend/src/test/factories.js';
import { checkLook, sizes } from '../../fixtures/checkLook.js';
import { expect, PASSWORD, test } from '../../fixtures/test.js';
import { CreateProjectPage } from '../../pages/auth/CreateProject.page.js';
import { LoginPage } from '../../pages/auth/Login.page.js';
import { SelectProjectPage } from '../../pages/auth/SelectProject.page.js';

const PATH = '/projects/new';
let form;
test.beforeEach(({ page }) => {
  form = new CreateProjectPage(page);
});

async function logInAs(page, addUser, roleName = 'Super Administrator') {
  const user = await addUser({ firstName: 'Shivam' });
  const organization = await createOrganization(undefined, user);
  await createMembership(undefined, user, organization, await findBuiltInRole(undefined, roleName));
  const login = new LoginPage(page);
  await login.open();
  await login.logIn(user.email, PASSWORD);
  await expect(page).toHaveURL('/projects');
  return { user, organization };
}
const projectsOf = (organization) =>
  Project.findAll({ where: { organizationId: organization.id } });

test('create the first project from the empty list; a double click creates one', async ({
  page,
  addUser,
}) => {
  const { user, organization } = await logInAs(page, addUser);
  await expect(page.getByRole('heading', { name: 'No projects yet' })).toBeVisible();
  await page.getByRole('link', { name: 'Create Project' }).last().click();
  await expect(page).toHaveURL(PATH);
  await expect(page.getByText('0 / 500 characters')).toBeVisible();

  await form.fillIn({ value: '25,00,00,000.50' });
  await expect(page.getByText('143 / 500 characters')).toBeVisible();
  await form.submitButton.dblclick();
  await expect(page).toHaveURL(/\/projects\/\d+\/dashboard$/);

  const [project] = await projectsOf(organization);
  await expect(page).toHaveURL(`/projects/${project.id}/dashboard`);
  expect(await projectsOf(organization)).toHaveLength(1);
  expect(project).toMatchObject({
    codeNumber: 1,
    name: 'ABC Residential Tower',
    value: '250000000.50',
    currency: 'INR',
    status: 'planning',
    progressPercent: 0,
    startDate: '2026-10-01',
    expectedCompletionDate: '2028-09-30',
    createdByUserId: user.id,
  });

  await page.goto('/projects');
  const list = new SelectProjectPage(page);
  await expect(list.cards).toHaveCount(1);
  await expect(list.card('ABC Residential Tower')).toContainText('PRJ-001');
  await expect(list.card('ABC Residential Tower')).toContainText('Planning');
  await expect(list.card('ABC Residential Tower')).toContainText('0% Progress');
});

test('"Back" goes to the list', async ({ page, addUser }) => {
  await logInAs(page, addUser);
  await page.goto(PATH);
  await form.backLink.click();
  await expect(page).toHaveURL('/projects');
});

test('a Member opening the form by its address sees the FORBIDDEN message, as from the API', async ({
  page,
  request,
  addUser,
}) => {
  const { user } = await logInAs(page, addUser, 'Member');
  await page.goto(PATH);
  await expect(page.getByRole('alert')).toHaveText(ERROR_CODES.FORBIDDEN.message);
  await expect(form.submitButton).toHaveCount(0);

  const login = await request.post('/api/auth/login', {
    data: { email: user.email, password: PASSWORD },
  });
  const response = await request.post('/api/projects', {
    headers: { Authorization: `Bearer ${(await login.json()).data.accessToken}` },
    data: { name: 'x' },
  });
  expect(response.status()).toBe(403);
  expect((await response.json()).error.message).toBe(ERROR_CODES.FORBIDDEN.message);
});

test('the form and the API reject the same fields with the same messages', async ({
  page,
  request,
  addUser,
}) => {
  const { user, organization } = await logInAs(page, addUser);
  const login = await request.post('/api/auth/login', {
    data: { email: user.email, password: PASSWORD },
  });
  const headers = { Authorization: `Bearer ${(await login.json()).data.accessToken}` };
  const valid = {
    name: 'Tower',
    type: 'residential',
    location: 'Pune',
    value: '1000',
    startDate: '2026-10-01',
    expectedCompletionDate: '2028-09-30',
  };

  for (const [field, value, apiValue, message] of [
    ['name', ' ', ' ', pm.name.required],
    ['location', 'a'.repeat(256), 'a'.repeat(256), pm.location.max],
    ['value', '0', 0, pm.value.positive],
    ['value', '1.234', 1.234, pm.value.decimals],
    ['expectedCompletionDate', '2026-09-30', '2026-09-30', pm.expectedCompletionDate.beforeStart],
    ['description', 'a'.repeat(501), 'a'.repeat(501), pm.description.max],
  ]) {
    await page.goto(PATH);
    await form.fillIn({ [field]: value });
    await form.submitButton.click();
    await expect(form[field]).toHaveAccessibleDescription(message);
    await expect(page.getByText(message, { exact: true })).toBeVisible();
    const response = await request.post('/api/projects', {
      headers,
      data: { ...valid, [field]: apiValue },
    });
    expect(response.status()).toBe(422);
    expect((await response.json()).error.fields).toEqual({ [field]: [message] });
  }
  await expect(page).toHaveURL(PATH);
  expect(await projectsOf(organization)).toHaveLength(0);
});

test('create project looks right at every size', async ({ page, addUser }) => {
  await logInAs(page, addUser);
  await page.goto(PATH);
  await form.fillIn();
  await page.locator('body').click({ position: { x: 5, y: 300 } });
  for (const size of sizes(780)) {
    await checkLook(page, 'create-project', size, { canScroll: true });
  }
});
