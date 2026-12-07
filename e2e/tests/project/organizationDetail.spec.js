import {
  createAssignedPerson,
  createPartner,
  createPartnerContact,
  createProjectPartner,
} from '../../../backend/src/test/factories.js';
import { checkLook, sizes } from '../../fixtures/checkLook.js';
import { addOwner, openProject } from '../../fixtures/project.js';
import { expect, test } from '../../fixtures/test.js';

/** The organization of Figma 2019:35008 with its four members, the first one primary. */
async function addFigmaOrganization({ user, organization, project }) {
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
      phoneNumber: '98765 43210',
      designation: 'Consultant',
    },
  );
  const projectPartner = await createProjectPartner(undefined, project, partner, {
    partnerRole: 'main_contractor',
  });
  await createAssignedPerson(
    undefined,
    projectPartner,
    { id: partner.primaryContactId },
    { projectRole: 'Project Manager' },
  );
  const others = [
    ['Amit Verma', 'amit', 'Site Engineer'],
    ['Priya Singh', 'priya', 'Site Supervisor'],
    ['Vikram Patel', 'vikram', 'Engineer'],
  ];
  for (const [fullName, mail, projectRole] of others) {
    const contact = await createPartnerContact(undefined, partner, {
      fullName,
      email: `${mail}@abcconstruction.com`,
    });
    await createAssignedPerson(undefined, projectPartner, contact, { projectRole });
  }
  return partner;
}

async function openOrganization(page, owner) {
  await openProject(page, owner.user, owner.project);
  // Clicking a cell other than the name opens the page (design answer 12).
  await page.getByText('rahul@abcconstruction.com').click();
  await expect(page).toHaveURL(new RegExp(`/projects/${owner.project.id}/organizations/\\d+$`));
  await expect(page.getByRole('heading', { level: 3, name: 'Project Members' })).toBeVisible();
}

test('Organization Detail matches Figma at every size', async ({ page, addUser }) => {
  const owner = await addOwner(addUser);
  await addFigmaOrganization(owner);
  await openOrganization(page, owner);
  await expect(page.getByText('4 Allocated Members')).toBeVisible();
  // Figma 2019:35008 is 935 px high.
  for (const size of sizes(935)) {
    await checkLook(page, 'organization-detail', size, { canScroll: true });
  }
});

test('Deactivate asks first, then the organization reads Inactive here and on the project', async ({
  page,
  addUser,
}) => {
  const owner = await addOwner(addUser);
  await addFigmaOrganization(owner);
  await openOrganization(page, owner);

  await page.getByRole('button', { name: 'Deactivate' }).click();
  const dialog = page.getByRole('dialog', { name: 'Deactivate ABC Construction?' });
  await expect(dialog).toContainText('on this project only');
  await dialog.getByRole('button', { name: 'Deactivate' }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByRole('button', { name: 'Activate' })).toBeVisible();

  // Reloaded from the API: the change was saved.
  await page.reload();
  await expect(page.getByRole('button', { name: 'Activate' })).toBeVisible();
  await page.getByRole('link', { name: 'Back to project' }).click();
  const row = page.getByRole('row', { name: /ABC Construction/ });
  await expect(row.getByText('INACTIVE')).toBeVisible();
});
