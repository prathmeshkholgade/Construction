import { ERROR_CODES } from '@construction/shared';
import { Organization } from '../../../backend/src/models/index.js';
import { checkLook, sizes } from '../../fixtures/checkLook.js';
import { expect, PASSWORD, test } from '../../fixtures/test.js';
import { CreateOrganizationPage } from '../../pages/auth/CreateOrganization.page.js';
import { LoginPage } from '../../pages/auth/Login.page.js';
import { OrganizationReadyPage } from '../../pages/auth/OrganizationReady.page.js';

const PATH = '/onboarding/ready';
let ready;
test.beforeEach(({ page }) => {
  ready = new OrganizationReadyPage(page);
});

/** Logs in as a new user with a profile and creates an organization through the form. */
async function createOrganization(page, addUser) {
  const user = await addUser({ firstName: 'Shivam', lastName: 'Gawali' });
  const login = new LoginPage(page);
  await login.open();
  await login.logIn(user.email, PASSWORD);
  const form = new CreateOrganizationPage(page);
  await form.fillIn({ typeLabel: 'Partnership' });
  await form.submitButton.click();
  await expect(page).toHaveURL(PATH);
  const [organization] = await Organization.findAll({ where: { ownerId: user.id } });
  return { user, organization };
}
const idOf = (organization) => `ORG-${String(organization.id).padStart(6, '0')}`;

test('create an organization, see the summary, reload, copy the ID', async ({
  page,
  context,
  addUser,
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const { organization } = await createOrganization(page, addUser);

  for (const step of ['created', 'reloaded']) {
    if (step === 'reloaded') await page.reload();
    await expect(ready.heading).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Acme Technologies Inc.' })).toBeVisible();
    await expect(ready.publicId).toHaveText(idOf(organization));
    await expect(ready.detail('Organization type')).toHaveText('Partnership');
    await expect(ready.detail('Organization owner')).toHaveText('Shivam Gawali');
    await expect(ready.detail('Business email')).toHaveText('contact@acme.test');
    await expect(ready.detail('Your role')).toHaveText('Super Administrator');
  }
  await expect(page.getByText('Verified Enterprise')).toHaveCount(0);
  await expect(page.getByText(/cloud region/i)).toHaveCount(0);

  await ready.copyButton.click();
  await expect(ready.status).toHaveText('Organization ID copied');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(idOf(organization));

  await ready.createProjectLink.click();
  await expect(page).toHaveURL('/projects/new');
  await page.goBack();
  await ready.backHomeLink.click();
  await expect(page).toHaveURL('/projects');
});

test('a suspended organization shows one clear screen with "Log out"', async ({
  page,
  addUser,
}) => {
  const { organization } = await createOrganization(page, addUser);
  await organization.update({ status: 'suspended' });
  await page.reload();

  const card = page.getByRole('region', { name: 'Organization suspended' });
  await expect(card).toBeVisible();
  await expect(card.getByText(ERROR_CODES.ORGANIZATION_SUSPENDED.message)).toBeVisible();
  await expect(ready.heading).toHaveCount(0);
  // Every organization page gives the same screen.
  await page.getByRole('heading', { name: 'Organization suspended' }).waitFor();
  await card.getByRole('button', { name: 'Log out' }).click();
  await expect(page).toHaveURL('/login');
});

test('organization is ready looks right at every size', async ({ page, addUser }) => {
  await createOrganization(page, addUser);
  await expect(page.getByRole('heading', { name: 'Acme Technologies Inc.' })).toBeVisible();
  for (const size of sizes(780)) {
    await checkLook(page, 'organization-ready', size, {
      canScroll: true,
      mask: [ready.publicId, ready.createdDate],
    });
  }
});
