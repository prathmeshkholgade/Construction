import { authMessages, ERROR_CODES } from '@construction/shared';
import {
  Organization,
  OrganizationMember,
  Project,
  User,
} from '../../../backend/src/models/index.js';
import { readCode, waitForMails } from '../../../backend/src/test/mail.js';
import {
  createMembership,
  createOrganization,
  createProject,
  findBuiltInRole,
} from '../../../backend/src/test/factories.js';
import { formatOrganizationId } from '../../../backend/src/utils/publicIds.js';
import { checkLook, sizes } from '../../fixtures/checkLook.js';
import { expect, PASSWORD, test } from '../../fixtures/test.js';
import { CreateOrganizationPage } from '../../pages/auth/CreateOrganization.page.js';
import { CreateProjectPage } from '../../pages/auth/CreateProject.page.js';
import { DashboardPage } from '../../pages/auth/Dashboard.page.js';
import { LoginPage } from '../../pages/auth/Login.page.js';
import { OrganizationReadyPage } from '../../pages/auth/OrganizationReady.page.js';
import { ProfilePage } from '../../pages/auth/Profile.page.js';
import { SelectProjectPage } from '../../pages/auth/SelectProject.page.js';
import { SignUpPage } from '../../pages/auth/SignUp.page.js';
import { VerifyEmailPage } from '../../pages/auth/VerifyEmail.page.js';

// AUTH-016: the pieces of the module together, in a real browser.

async function logIn(page, email, landsOn) {
  const login = new LoginPage(page);
  await login.open();
  await login.logIn(email, PASSWORD);
  await expect(page).toHaveURL(landsOn);
}
/** Leaves without logging out: the browser is closed, so the session cookie is gone. */
async function closeBrowser(page) {
  await page.context().clearCookies();
  await page.goto('about:blank');
}
/** Logs out with the "X" of the top bar of the onboarding and project pages. */
async function logOutFromTopBar(page) {
  await page.getByRole('button', { name: 'Log out' }).click();
  await page
    .getByRole('dialog', { name: 'Log out?' })
    .getByRole('button', { name: 'Log out' })
    .click();
  await expect(page).toHaveURL('/login');
}
/** Later pages opened by their address lead back to `step`. */
async function expectLaterPagesLeadTo(page, step, laterPaths) {
  for (const path of laterPaths) {
    await page.goto(path);
    await expect(page).toHaveURL(step);
  }
}
async function tokenOf(request, email) {
  const login = await request.post('/api/auth/login', { data: { email, password: PASSWORD } });
  return { Authorization: `Bearer ${(await login.json()).data.accessToken}` };
}
/** A Super Administrator of a new organization with one project. */
async function addOwner(addUser, name, changes) {
  const user = await addUser({ firstName: name, lastName: 'Owner', ...changes });
  const organization = await createOrganization(undefined, user, {
    name: `${name} Builders`,
    businessEmail: `office@${name.toLowerCase()}.test`,
  });
  const superAdministrator = await findBuiltInRole(undefined, 'Super Administrator');
  await createMembership(undefined, user, organization, superAdministrator);
  const project = await createProject(undefined, organization, user, {
    codeNumber: 1,
    name: `${name} Tower`,
    location: `${name} City`,
  });
  return { user, organization, project };
}

test('new user: sign up to the dashboard, leaving at every step and resuming there', async ({
  page,
  users,
}) => {
  test.setTimeout(120_000);
  const email = users.email();
  const later = ['/onboarding/organization', '/onboarding/ready', '/projects', '/projects/new'];

  // 1. Sign up: the verify email step.
  const signUp = new SignUpPage(page);
  await signUp.open();
  await signUp.signUp({
    fullName: 'Asha Rao',
    email,
    phoneNumber: '98765 43210',
    password: PASSWORD,
    confirmPassword: PASSWORD,
  });
  await expect(page).toHaveURL('/verify-email');
  await closeBrowser(page);
  await logIn(page, email, '/verify-email');
  await expectLaterPagesLeadTo(page, '/verify-email', ['/onboarding/profile', ...later]);

  // 2. Verify: the profile step. Logging in sent no new code, so the first one still works.
  const [mail] = await waitForMails(email);
  await new VerifyEmailPage(page).verify(readCode(mail));
  await expect(page).toHaveURL('/onboarding/profile');
  await closeBrowser(page);
  await logIn(page, email, '/onboarding/profile');
  await expectLaterPagesLeadTo(page, '/onboarding/profile', ['/verify-email', ...later]);

  // 3. Profile, filled from sign up: the organization step.
  const profile = new ProfilePage(page);
  await expect(profile.firstName).toHaveValue('Asha');
  await expect(profile.lastName).toHaveValue('Rao');
  await profile.continueButton.click();
  await expect(page).toHaveURL('/onboarding/organization');
  await logOutFromTopBar(page);
  await logIn(page, email, '/onboarding/organization');
  await expectLaterPagesLeadTo(page, '/onboarding/organization', ['/verify-email', ...later]);

  // 4. Organization: onboarding is finished.
  const organizationPage = new CreateOrganizationPage(page);
  await organizationPage.fillIn({ name: 'Rao Constructions' });
  await organizationPage.submitButton.click();
  await expect(page).toHaveURL('/onboarding/ready');
  const ready = new OrganizationReadyPage(page);
  await expect(ready.heading).toBeVisible();
  await logOutFromTopBar(page);
  // Back at the project list, which is still empty; the finished steps cannot be opened again.
  await logIn(page, email, '/projects');
  await expect(page.getByRole('heading', { name: 'No projects yet' })).toBeVisible();
  await page.goto('/verify-email');
  await expect(page).toHaveURL('/projects');
  await page.goto('/onboarding/organization');
  await expect(page).toHaveURL('/onboarding/ready');

  // 5. Create a project from the ready screen: its dashboard.
  await ready.createProjectLink.click();
  await expect(page).toHaveURL('/projects/new');
  const createProject = new CreateProjectPage(page);
  await createProject.fillIn({ name: 'Rao Heights' });
  await createProject.submitButton.click();
  await expect(page).toHaveURL(/\/projects\/\d+\/dashboard$/);
  const dashboard = new DashboardPage(page);
  await expect(dashboard.projectName).toHaveText('Rao Heights');
  await expect(dashboard.header).toContainText('PRJ-001');
  await expect(dashboard.header).toContainText('Asha Rao');

  // Returning user: log in, select the project, reach the dashboard.
  await dashboard.logOut();
  await expect(page).toHaveURL('/login');
  await logIn(page, email, '/projects');
  await new SelectProjectPage(page)
    .card('Rao Heights')
    .getByRole('link', { name: 'Open Project' })
    .click();
  await expect(dashboard.projectName).toHaveText('Rao Heights');

  const user = await User.findOne({ where: { email } });
  const [organization] = await Organization.findAll({ where: { ownerId: user.id } });
  expect(organization.name).toBe('Rao Constructions');
  expect(await Project.count({ where: { organizationId: organization.id } })).toBe(1);
});

test('two organizations: no page, address or request of one shows anything of the other', async ({
  page,
  request,
  addUser,
}) => {
  const ours = await addOwner(addUser, 'Alpha');
  const theirs = await addOwner(addUser, 'Bravo');
  const secrets = [
    theirs.organization.name,
    formatOrganizationId(theirs.organization.id),
    theirs.organization.businessEmail,
    theirs.project.name,
    theirs.project.location,
    theirs.user.email,
  ];

  // Every answer of the API to this browser.
  const answers = [];
  page.on('response', (response) => {
    if (response.url().includes('/api/')) answers.push(response.text().catch(() => ''));
  });

  await logIn(page, ours.user.email, '/projects');
  const projects = new SelectProjectPage(page);
  await expect(projects.cards).toHaveCount(1);
  await expect(projects.card('Alpha Tower')).toBeVisible();
  await page.goto('/onboarding/ready');
  await expect(page.getByText('Alpha Builders').first()).toBeVisible();
  await page.goto(`/projects/${ours.project.id}/dashboard`);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Alpha Tower');
  await page.goto(`/projects/${theirs.project.id}/dashboard`);
  await expect(page.getByRole('heading', { name: 'Project not found' })).toBeVisible();

  for (const text of await Promise.all(answers)) {
    for (const secret of secrets) expect(text).not.toContain(secret);
  }
  for (const secret of secrets) await expect(page.getByText(secret)).toHaveCount(0);

  // The same through the API with our token.
  const headers = await tokenOf(request, ours.user.email);
  const asked = [
    await request.get(`/api/projects/${theirs.project.id}`, { headers }),
    await request.get('/api/projects', { headers }),
    await request.get(`/api/projects?organizationId=${theirs.organization.id}`, { headers }),
    await request.get('/api/organizations/current', { headers }),
    await request.post('/api/projects', {
      headers,
      data: { organizationId: theirs.organization.id, name: 'X', type: 'residential' },
    }),
  ];
  expect(asked.map((response) => response.status())).toEqual([404, 200, 422, 200, 422]);
  for (const response of asked) {
    const text = await response.text();
    for (const secret of secrets) expect(text).not.toContain(secret);
  }
  expect(await Project.count({ where: { organizationId: theirs.organization.id } })).toBe(1);
});

test('a blocked user is sent to the login page on the next request', async ({ page, addUser }) => {
  const { user } = await addOwner(addUser, 'Charlie');
  await logIn(page, user.email, '/projects');
  const openProject = new SelectProjectPage(page)
    .card('Charlie Tower')
    .getByRole('link', { name: 'Open Project' });
  await expect(openProject).toBeVisible();
  await User.update({ status: 'blocked' }, { where: { id: user.id } });

  // The list is already on screen; opening the project is the next request.
  await openProject.click();
  await expect(page).toHaveURL('/login');
  await expect(new LoginPage(page).alert).toHaveText(authMessages.sessionEnded);
  // Logging in again shows why.
  const login = new LoginPage(page);
  await login.logIn(user.email, PASSWORD);
  await expect(login.alert).toHaveText(ERROR_CODES.ACCOUNT_BLOCKED.message);
});

test('a changed role works on the next request, and after a reload on screen too', async ({
  page,
  addUser,
}) => {
  const { user, organization } = await addOwner(addUser, 'Delta');
  // A second Super Administrator, so the organization keeps one.
  const colleague = await addUser({ firstName: 'Echo' });
  await createMembership(
    undefined,
    colleague,
    organization,
    await findBuiltInRole(undefined, 'Super Administrator'),
  );
  await logIn(page, colleague.email, '/projects');
  const projects = new SelectProjectPage(page);
  await projects.createProjectLink.click();
  const createProject = new CreateProjectPage(page);
  await createProject.fillIn({ name: 'Not Allowed Tower' });

  const member = await findBuiltInRole(undefined, 'Member');
  await OrganizationMember.update(
    { roleId: member.id },
    { where: { userId: colleague.id, organizationId: organization.id } },
  );
  await createProject.submitButton.click();
  await expect(page.getByRole('alert')).toHaveText(ERROR_CODES.FORBIDDEN.message);
  expect(await Project.count({ where: { name: 'Not Allowed Tower' } })).toBe(0);

  await page.goto('/projects');
  await expect(projects.cards).toHaveCount(1);
  await expect(projects.createProjectLink).toHaveCount(0);
  expect(user.id).not.toBe(colleague.id);
});

test('a suspended organization shows one screen with "Log out", at every size', async ({
  page,
  addUser,
}) => {
  const { user, organization } = await addOwner(addUser, 'Foxtrot');
  await logIn(page, user.email, '/projects');
  const openProject = new SelectProjectPage(page)
    .card('Foxtrot Tower')
    .getByRole('link', { name: 'Open Project' });
  await expect(openProject).toBeVisible();
  await Organization.update({ status: 'suspended' }, { where: { id: organization.id } });
  await openProject.click();
  await expect(page.getByText(ERROR_CODES.ORGANIZATION_SUSPENDED.message)).toBeVisible();
  for (const size of sizes(780)) {
    await checkLook(page, 'organization-suspended', size);
  }
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.getByRole('main').getByRole('button', { name: 'Log out' }).click();
  await expect(page).toHaveURL('/login');
});

test('keyboard only: log in, create a project, open it and log out', async ({ page, addUser }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await addOwner(addUser, 'Golf');
  const user = await User.findOne({ where: { firstName: 'Golf' }, order: [['id', 'DESC']] });
  const tabTo = async (locator, limit = 60) => {
    for (let i = 0; i < limit; i += 1) {
      if (await locator.evaluate((element) => element === document.activeElement)) return;
      await page.keyboard.press('Tab');
    }
    throw new Error('Not reached with Tab');
  };
  /** A date field takes day and month in the order of the computer's language: find it out. */
  const typeDate = async (locator, iso) => {
    const [year, month, day] = iso.split('-');
    await tabTo(locator);
    await page.keyboard.type('01022026');
    const isDayFirst = (await locator.inputValue()) === '2026-02-01';
    // Back from the year to the first part of the same field, and type over it.
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.type(isDayFirst ? `${day}${month}${year}` : `${month}${day}${year}`);
    await expect(locator).toHaveValue(iso);
  };

  const login = new LoginPage(page);
  await login.open();
  await tabTo(login.email);
  await page.keyboard.type(user.email);
  await page.keyboard.press('Tab');
  await page.keyboard.type(PASSWORD);
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL('/projects');

  const projects = new SelectProjectPage(page);
  await tabTo(projects.createProjectLink);
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL('/projects/new');
  const form = new CreateProjectPage(page);
  await tabTo(form.name);
  await page.keyboard.type('Keyboard Tower');
  await tabTo(form.type);
  await page.keyboard.type('Commercial');
  await tabTo(form.location);
  await page.keyboard.type('Nashik');
  await tabTo(form.value);
  await page.keyboard.type('1500000');
  await typeDate(form.startDate, '2026-10-01');
  await typeDate(form.expectedCompletionDate, '2028-09-30');
  await tabTo(form.submitButton);
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/projects\/\d+\/dashboard$/);
  const dashboard = new DashboardPage(page);
  await expect(dashboard.projectName).toHaveText('Keyboard Tower');
  const saved = await Project.findOne({ where: { name: 'Keyboard Tower' } });
  expect(saved.get({ plain: true })).toMatchObject({
    type: 'commercial',
    location: 'Nashik',
    startDate: '2026-10-01',
    expectedCompletionDate: '2028-09-30',
  });

  await tabTo(dashboard.sidebar.getByRole('button', { name: 'Log out' }));
  await page.keyboard.press('Enter');
  const dialog = page.getByRole('dialog', { name: 'Log out?' });
  await expect(dialog).toBeVisible();
  await tabTo(dialog.getByRole('button', { name: 'Log out' }), 5);
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL('/login');
});
