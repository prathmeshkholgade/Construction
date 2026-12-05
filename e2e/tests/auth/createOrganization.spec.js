import { authMessages, commonMessages, organizationMessages as om } from '@construction/shared';
import { Organization, OrganizationMember, Role } from '../../../backend/src/models/index.js';
import { checkLook, sizes } from '../../fixtures/checkLook.js';
import { solidPng } from '../../fixtures/images.js';
import { expect, PASSWORD, test } from '../../fixtures/test.js';
import { CreateOrganizationPage } from '../../pages/auth/CreateOrganization.page.js';
import { LoginPage } from '../../pages/auth/Login.page.js';
import { ProfilePage } from '../../pages/auth/Profile.page.js';

const PATH = '/onboarding/organization';
// Creating the organization opens "Your organization is ready" (AUTH-011).
const DONE_PATH = '/onboarding/ready';
let organizationPage;
test.beforeEach(({ page }) => {
  organizationPage = new CreateOrganizationPage(page);
});

async function logIn(page, email) {
  const login = new LoginPage(page);
  await login.open();
  await login.logIn(email, PASSWORD);
}
/** Logs in as a user who finished the profile and has no organization. */
async function openPage(page, addUser, changes) {
  const user = await addUser({ firstName: 'Shivam', lastName: 'Gawali', ...changes });
  await logIn(page, user.email);
  await expect(page).toHaveURL(PATH);
  return user;
}
const ownedBy = (user) => Organization.findAll({ where: { ownerId: user.id } });

test('create an organization without a logo; onboarding is finished', async ({ page, addUser }) => {
  const user = await openPage(page, addUser);
  await expect(organizationPage.country).toHaveValue('IN');
  await expect(organizationPage.phoneCountry).toHaveValue('IN');
  await organizationPage.fillIn({ website: 'https://www.acme.test' });
  // A double click creates one organization.
  await organizationPage.submitButton.dblclick();
  await expect(page).toHaveURL(DONE_PATH);

  const organizations = await ownedBy(user);
  expect(organizations).toHaveLength(1);
  expect(organizations[0]).toMatchObject({
    name: 'Acme Technologies Inc.',
    country: 'IN',
    logoFile: null,
    website: 'https://www.acme.test',
  });
  const membership = await OrganizationMember.findOne({
    where: { userId: user.id },
    include: { model: Role, as: 'role' },
  });
  expect(membership.role.name).toBe('Super Administrator');

  await page.getByRole('button', { name: 'Log out' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Log out' }).click();
  // Logging in again opens the project list; the finished step leads to the ready screen.
  await logIn(page, user.email);
  await expect(page).toHaveURL('/projects');
  await page.goto(PATH);
  await expect(page).toHaveURL(DONE_PATH);
});

test('create an organization with a logo; only members can read it', async ({
  page,
  request,
  addUser,
}) => {
  const user = await openPage(page, addUser);
  await organizationPage.chooseButton.focus();
  const [chooser] = await Promise.all([
    page.waitForEvent('filechooser'),
    page.keyboard.press('Enter'),
  ]);
  const logo = solidPng(48, [0, 34, 112], 'logo.png');
  await chooser.setFiles(logo);
  await expect(organizationPage.preview).toHaveAttribute('src', /^blob:/);
  await organizationPage.fillIn();
  await organizationPage.submitButton.click();
  await expect(page).toHaveURL(DONE_PATH);

  const [organization] = await ownedBy(user);
  expect(organization.logoFile).toMatch(/^[0-9a-f-]{36}\.png$/);

  const login = await request.post('/api/auth/login', {
    data: { email: user.email, password: PASSWORD },
  });
  const { accessToken } = (await login.json()).data;
  const read = await request.get('/api/organizations/current/logo', {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  expect(read.status()).toBe(200);
  expect(read.headers()['content-type']).toBe('image/png');
  expect(Buffer.compare(await read.body(), logo.buffer)).toBe(0);

  const stranger = await addUser();
  const strangerLogin = await request.post('/api/auth/login', {
    data: { email: stranger.email, password: PASSWORD },
  });
  const refused = await request.get('/api/organizations/current/logo', {
    headers: { Authorization: `Bearer ${(await strangerLogin.json()).data.accessToken}` },
  });
  expect(refused.status()).toBe(403);
});

test('"Back" shows the saved profile, and saving it comes back', async ({ page, addUser }) => {
  await openPage(page, addUser, { jobTitle: 'Site Engineer' });
  await organizationPage.backLink.click();
  const profile = new ProfilePage(page);
  await expect(page).toHaveURL('/onboarding/profile');
  await expect(profile.firstName).toHaveValue('Shivam');
  await expect(profile.jobTitle).toHaveValue('Site Engineer');
  await profile.continueButton.click();
  await expect(page).toHaveURL(PATH);
});

test('the form and the API reject the same fields with the same messages', async ({
  page,
  request,
  addUser,
}) => {
  const { email } = await openPage(page, addUser);
  const login = await request.post('/api/auth/login', { data: { email, password: PASSWORD } });
  const headers = { Authorization: `Bearer ${(await login.json()).data.accessToken}` };
  const valid = {
    name: 'Acme',
    type: 'company',
    businessEmail: 'contact@acme.test',
    contactPhoneCountry: 'IN',
    contactPhoneNumber: '9876543210',
    country: 'IN',
    state: 'Maharashtra',
    city: 'Pune',
    streetAddress: '1 Example Road',
  };
  const long = 'a'.repeat(101);

  for (const [field, name, value, message] of [
    ['name', 'name', '', om.name.required],
    ['businessEmail', 'businessEmail', 'not-an-email', authMessages.email.invalid],
    ['phoneNumber', 'contactPhoneNumber', '12ab', authMessages.phoneNumber.invalid],
    ['website', 'website', 'www.acme.test', om.website.invalid],
    ['city', 'city', long, om.city.max],
  ]) {
    await page.reload();
    await organizationPage.fillIn({ [field]: value });
    await organizationPage.submitButton.click();
    await expect(organizationPage[field]).toHaveAccessibleDescription(message);
    await expect(page.getByText(message, { exact: true })).toBeVisible();
    const response = await request.post('/api/organizations', {
      headers,
      multipart: { ...valid, [name]: value },
    });
    expect(response.status()).toBe(422);
    expect((await response.json()).error.fields).toEqual({ [name]: [message] });
  }

  // The browser and the API check the type; only the API sees that a PNG is not one.
  const svg = { name: 'a.svg', mimeType: 'image/svg+xml', buffer: Buffer.from('<svg/>') };
  const fake = { name: 'fake.png', mimeType: 'image/png', buffer: Buffer.from('not an image') };
  for (const [file, onlyApi] of [
    [svg, false],
    [fake, true],
  ]) {
    await page.reload();
    await organizationPage.logoInput.setInputFiles(file);
    if (onlyApi) {
      await organizationPage.fillIn();
      await organizationPage.submitButton.click();
    }
    await expect(page.getByRole('alert')).toHaveText(commonMessages.image.invalidType);
    const response = await request.post('/api/organizations', {
      headers,
      multipart: { ...valid, logo: file },
    });
    expect(response.status()).toBe(422);
    expect((await response.json()).error.fields).toEqual({
      logo: [commonMessages.image.invalidType],
    });
  }
  await expect(page).toHaveURL(PATH);
});

test('create organization looks right at every size', async ({ page, addUser }) => {
  await openPage(page, addUser);
  await organizationPage.fillIn({
    businessEmail: 'contact@acme.com',
    state: 'California',
    city: 'San Francisco',
    streetAddress: 'Suite 400, 100 Montgomery Street',
    website: 'https://www.acmetech.com',
  });
  await organizationPage.phoneCountry.selectOption('US');
  await organizationPage.country.selectOption('US');
  await page.locator('body').click({ position: { x: 5, y: 300 } });
  for (const size of sizes(1156)) {
    await checkLook(page, 'create-organization', size, { canScroll: true });
  }
});
