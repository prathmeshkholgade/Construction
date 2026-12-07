import { partnerMessages as m } from '@construction/shared';
import {
  createAssignedPerson,
  createPartner,
  createPartnerContact,
  createProjectPartner,
} from '../../../backend/src/test/factories.js';
import { checkLook, sizes } from '../../fixtures/checkLook.js';
import { addOwner, openProject } from '../../fixtures/project.js';
import { expect, test } from '../../fixtures/test.js';

/** ABC Construction on the project, with Rahul Sharma (primary) and Amit Verma assigned. */
async function addOrganization({ user, organization, project }) {
  const partner = await createPartner(
    undefined,
    organization,
    user,
    {
      name: 'ABC Construction',
      type: 'contractor',
      email: 'contact@abcconstruction.com',
      phoneCountry: 'IN',
      phoneNumber: '7894561238',
      city: 'Mumbai',
      country: 'IN',
    },
    {
      fullName: 'Rahul Sharma',
      email: 'rahul@abcconstruction.com',
      phoneCountry: 'IN',
      phoneNumber: '9876543210',
      designation: 'Consultant',
    },
  );
  const projectPartner = await createProjectPartner(undefined, project, partner);
  await createAssignedPerson(
    undefined,
    projectPartner,
    { id: partner.primaryContactId },
    { projectRole: 'Project Manager' },
  );
  const amit = await createPartnerContact(undefined, partner, {
    fullName: 'Amit Verma',
    email: 'amit@abcconstruction.com',
    designation: 'Site Engineer',
  });
  await createAssignedPerson(undefined, projectPartner, amit, { projectRole: 'Site Engineer' });
  return partner;
}

/** From the project page, through Organization Detail, to Edit Organization. */
async function openEditPage(page, owner) {
  await openProject(page, owner.user, owner.project);
  await page.getByRole('link', { name: 'ABC Construction' }).click();
  await page.getByRole('link', { name: 'Edit Organization' }).click();
  await expect(page).toHaveURL(/\/organizations\/\d+\/edit$/);
  await expect(page.getByLabel('Organization Name')).toHaveValue('ABC Construction');
}

test('the filled Edit Organization page looks right at every size', async ({ page, addUser }) => {
  const owner = await addOwner(addUser);
  await addOrganization(owner);
  await openEditPage(page, owner);
  // No Figma frame: the Add Organization frame (970 px high), filled in.
  for (const size of sizes(970)) {
    await checkLook(page, 'edit-organization', size, { canScroll: true });
  }
});

test('an emptied name shows the shared message on screen', async ({ page, addUser }) => {
  const owner = await addOwner(addUser);
  await addOrganization(owner);
  await openEditPage(page, owner);
  await page.getByLabel('Organization Name').fill('');
  await page.getByRole('button', { name: 'Save Changes' }).click();
  await expect(page.getByText(m.name.required)).toBeVisible();
});

test('changes and another primary contact are saved and shown on Organization Detail', async ({
  page,
  addUser,
}) => {
  const owner = await addOwner(addUser);
  await addOrganization(owner);
  await openEditPage(page, owner);
  await page.getByLabel('City').fill('Pune');
  await page.getByLabel('Primary Contact', { exact: true }).selectOption({ label: 'Amit Verma' });
  await expect(page.getByLabel('Full Name')).toHaveValue('Amit Verma');
  await page.getByRole('button', { name: 'Save Changes' }).click();

  await expect(page.getByRole('heading', { level: 2, name: 'Organization Detail' })).toBeVisible();
  const info = page.locator('section', {
    has: page.getByRole('heading', { name: 'Organization Information' }),
  });
  await expect(info).toContainText('Pune, India');
  await expect(info).toContainText('Amit Verma (Site Engineer)');
  await expect(page.getByRole('img', { name: 'Primary contact' })).toHaveCount(1);
  const amitRow = page.getByRole('row', { name: /Amit Verma/ });
  await expect(amitRow.getByRole('img', { name: 'Primary contact' })).toBeVisible();
});

test('a name used by another organization shows the API message', async ({ page, addUser }) => {
  const owner = await addOwner(addUser);
  await addOrganization(owner);
  await createPartner(undefined, owner.organization, owner.user, {
    codeNumber: 2,
    name: 'Zenith Steel',
  });
  await openEditPage(page, owner);
  await page.getByLabel('Organization Name').fill('zenith steel');
  await page.getByRole('button', { name: 'Save Changes' }).click();
  await expect(page.getByText(m.name.taken)).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Choose the existing organization' }),
  ).toBeVisible();
});
