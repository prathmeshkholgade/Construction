import { authMessages, partnerContactMessages as cm } from '@construction/shared';
import { createPartnerContact } from '../../../backend/src/test/factories.js';
import { checkLook } from '../../fixtures/checkLook.js';
import {
  addFigmaOrganization,
  addOwner,
  openProject,
  openRowMenu,
} from '../../fixtures/project.js';
import { expect, test } from '../../fixtures/test.js';

async function openOrganization(page, owner, partner) {
  await openProject(page, owner.user, owner.project);
  await page.goto(`/projects/${owner.project.id}/organizations/${partner.id}`);
  await expect(page.getByRole('heading', { level: 3, name: 'Project Members' })).toBeVisible();
}

const membersTable = (page) =>
  page.locator('section', { has: page.getByRole('heading', { name: 'Project Members' }) });

test('Add Member: the dialog looks right, and an existing contact joins', async ({
  page,
  addUser,
}) => {
  const owner = await addOwner(addUser);
  const partner = await addFigmaOrganization(owner);
  await createPartnerContact(undefined, partner, {
    fullName: 'Neha Joshi',
    email: 'neha@abcconstruction.com',
    designation: 'Architect',
  });
  await openOrganization(page, owner, partner);

  await page.getByRole('button', { name: 'Add Member' }).click();
  const dialog = page.getByRole('dialog', { name: 'Add Member' });
  await expect(dialog.getByLabel('Existing Contact', { exact: true })).toBeVisible();
  for (const size of [
    [1440, 935],
    [375, 812],
  ]) {
    await checkLook(page, 'add-member', size, { canScroll: true });
  }
  await page.setViewportSize({ width: 1440, height: 935 });

  await dialog
    .getByLabel('Existing Contact', { exact: true })
    .selectOption({ label: 'Neha Joshi · Architect' });
  await dialog.getByLabel('Project Role').fill('Design Lead');
  await dialog.getByRole('button', { name: 'Add Member' }).click();
  await expect(dialog).toBeHidden();
  const row = membersTable(page).getByRole('row', { name: /Neha Joshi/ });
  await expect(row).toContainText('Design Lead');
  await expect(page.getByText('5 Allocated Members')).toBeVisible();
});

test('Add Member: a new contact, after the shared messages on screen', async ({
  page,
  addUser,
}) => {
  const owner = await addOwner(addUser);
  const partner = await addFigmaOrganization(owner);
  await openOrganization(page, owner, partner);

  await page.getByRole('button', { name: 'Add Member' }).click();
  const dialog = page.getByRole('dialog', { name: 'Add Member' });
  // Every contact is a member already: only a new person can be entered.
  await expect(dialog.getByText(/Enter a new person/)).toBeVisible();
  await dialog.getByRole('button', { name: 'Add Member' }).click();
  await expect(dialog.getByText(cm.fullName.required)).toBeVisible();
  await expect(dialog.getByText(authMessages.email.required)).toBeVisible();
  await expect(dialog.getByText(cm.projectRole.required)).toBeVisible();

  await dialog.getByLabel('Full Name').fill('Neha Joshi');
  await dialog.getByLabel('Email Address').fill('neha@abcconstruction.com');
  await dialog.getByLabel('Project Role').fill('Architect');
  await dialog.getByRole('button', { name: 'Add Member' }).click();
  await expect(dialog).toBeHidden();
  await expect(membersTable(page).getByRole('row', { name: /Neha Joshi/ })).toContainText(
    'Architect',
  );
});

test('Edit Member and Deactivate from the row menu', async ({ page, addUser }) => {
  const owner = await addOwner(addUser);
  const partner = await addFigmaOrganization(owner);
  await openOrganization(page, owner, partner);

  await openRowMenu(page, 'Actions for Amit Verma');
  await page.getByRole('menuitem', { name: 'Edit' }).click();
  const edit = page.getByRole('dialog', { name: 'Edit Member' });
  await expect(edit).toContainText('every project of ABC Construction');
  await expect(edit.getByLabel('Project Role')).toHaveValue('Site Engineer');
  await edit.getByLabel('Project Role').fill('Senior Site Engineer');
  await edit.getByRole('button', { name: 'Save Changes' }).click();
  await expect(edit).toBeHidden();
  const amit = membersTable(page).getByRole('row', { name: /Amit Verma/ });
  await expect(amit).toContainText('Senior Site Engineer');

  await openRowMenu(page, 'Actions for Amit Verma');
  await page.getByRole('menuitem', { name: 'Deactivate' }).click();
  await page
    .getByRole('dialog', { name: 'Deactivate Amit Verma?' })
    .getByRole('button', { name: 'Deactivate' })
    .click();
  await expect(amit.getByText('Inactive')).toBeVisible();
  await expect(page.getByText('3 Allocated Members')).toBeVisible();
});
