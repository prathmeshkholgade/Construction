import { authMessages, partnerMessages as m } from '@construction/shared';
import { createPartner } from '../../../backend/src/test/factories.js';
import { checkLook, sizes } from '../../fixtures/checkLook.js';
import { addOwner, openProject } from '../../fixtures/project.js';
import { expect, test } from '../../fixtures/test.js';

async function openAddPage(page, owner) {
  await openProject(page, owner.user, owner.project);
  await page.getByRole('button', { name: '+ Add Organization' }).click();
  const dialog = page.getByRole('dialog', { name: 'Add Organization' });
  // The link shows once the list has loaded.
  await dialog.getByRole('link', { name: 'Add a new organization' }).click();
  await expect(page).toHaveURL(`/projects/${owner.project.id}/organizations/new`);
  // The dialog has an h2 of the same name: wait for the page's own card.
  await expect(
    page.getByRole('heading', { level: 3, name: 'Organization Information' }),
  ).toBeVisible();
  await expect(page.getByRole('dialog')).toBeHidden();
}

async function fillForm(page, name) {
  await page.getByLabel('Organization Name').fill(name);
  await page.getByLabel('Organization Type').selectOption('contractor');
  await page.getByLabel('Organization Role').selectOption('main_contractor');
  await page.getByLabel('Company Email').fill('contact@apexinfra.test');
  await page.getByLabel('City').fill('Bhopal');
  await page.getByLabel('Full Name').fill('Rajesh Kumar');
  await page.getByLabel('Email Address').fill('rajesh@apexinfra.test');
  await page.getByLabel('Project Role').fill('Site Lead');
}

test('the empty Add Organization page matches Figma at every size', async ({ page, addUser }) => {
  const owner = await addOwner(addUser);
  await openAddPage(page, owner);
  // Figma 2019:35280 is 970 px high.
  for (const size of sizes(970)) {
    await checkLook(page, 'add-organization', size, { canScroll: true });
  }
});

test('an empty form shows the shared messages under the fields', async ({ page, addUser }) => {
  const owner = await addOwner(addUser);
  await openAddPage(page, owner);
  await page.getByRole('button', { name: 'Add Organization' }).click();
  await expect(page.getByText(m.name.required)).toBeVisible();
  await expect(page.getByText(m.partnerRole.invalid)).toBeVisible();
  await expect(page.getByText(authMessages.email.required)).toHaveCount(2);
});

test('a new organization is saved and shown on the project page', async ({ page, addUser }) => {
  const owner = await addOwner(addUser);
  await openAddPage(page, owner);
  await fillForm(page, 'Apex Infra');
  await page.getByRole('button', { name: 'Add Organization' }).click();
  await expect(page).toHaveURL(`/projects/${owner.project.id}`);
  await expect(page.getByRole('link', { name: 'Apex Infra' })).toBeVisible();
  await expect(page.getByText('1 assigned partner entity and prime trade firms')).toBeVisible();
});

test('a name already used shows the API message and adds the existing one', async ({
  page,
  addUser,
}) => {
  const owner = await addOwner(addUser);
  await createPartner(undefined, owner.organization, owner.user, {
    codeNumber: 1,
    name: 'Apex Infra',
    type: 'contractor',
  });
  await openAddPage(page, owner);
  await fillForm(page, 'APEX INFRA');
  await page.getByRole('button', { name: 'Add Organization' }).click();
  await expect(page.getByText(m.name.taken)).toBeVisible();
  await page.getByRole('button', { name: 'Choose the existing organization' }).click();
  const dialog = page.getByRole('dialog', { name: 'Add Organization' });
  await expect(dialog.getByRole('radio', { name: /Apex Infra/ })).toBeChecked();
  await dialog.getByLabel('Organization Role').selectOption('subcontractor');
  await dialog.getByRole('button', { name: 'Add Organization' }).click();
  await expect(page).toHaveURL(`/projects/${owner.project.id}`);
  await expect(page.getByRole('link', { name: 'Apex Infra' })).toBeVisible();
});

test('the choose dialog adds an existing partner and looks the same', async ({ page, addUser }) => {
  const owner = await addOwner(addUser);
  for (const [i, [name, type]] of [
    ['ABC Construction', 'contractor'],
    ['BuildRight', 'subcontractor'],
    ['Delta Consultants', 'consultant'],
  ].entries()) {
    await createPartner(undefined, owner.organization, owner.user, {
      codeNumber: i + 1,
      name,
      type,
    });
  }
  await openProject(page, owner.user, owner.project);
  await page.getByRole('button', { name: '+ Add Organization' }).click();
  const dialog = page.getByRole('dialog', { name: 'Add Organization' });
  await expect(dialog.getByRole('radio')).toHaveCount(3);
  for (const size of [
    [1440, 970],
    [375, 812],
  ]) {
    // The project page under the dialog is taller than the window.
    await checkLook(page, 'choose-organization', size, { canScroll: true });
  }
  await dialog.getByRole('searchbox', { name: 'Search organizations' }).fill('delta');
  await expect(dialog.getByRole('radio')).toHaveCount(1);
  await dialog.getByText('Delta Consultants').click();
  await dialog.getByLabel('Organization Role').selectOption('structural_consultant');
  await dialog.getByRole('button', { name: 'Add Organization' }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByRole('link', { name: 'Delta Consultants' })).toBeVisible();
});
