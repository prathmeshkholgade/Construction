import { projectMessages as pm } from '@construction/shared';
import { checkLook, sizes } from '../../fixtures/checkLook.js';
import { addOwner, openProject } from '../../fixtures/project.js';
import { expect, test } from '../../fixtures/test.js';

async function openEdit(page, owner) {
  await openProject(page, owner.user, owner.project);
  await page.getByRole('link', { name: 'Edit Project' }).click();
  await expect(page).toHaveURL(`/projects/${owner.project.id}/edit`);
  await expect(page.getByRole('heading', { level: 2, name: 'Edit Project' })).toBeVisible();
}

test('Edit Project shows the current values and looks the same at every size', async ({
  page,
  addUser,
}) => {
  const owner = await addOwner(addUser);
  await openEdit(page, owner);
  await expect(page.getByLabel('Project Name')).toHaveValue('ABC Residential Tower');
  await expect(page.getByLabel('Project Owner')).toHaveValue('ABC Enterprise');
  // Based on the Add Organization frame (2019:35280, 970 px high): no frame of its own.
  for (const size of sizes(970)) {
    await checkLook(page, 'edit-project', size, { canScroll: true });
  }
});

test('an empty required field shows the shared message under it', async ({ page, addUser }) => {
  const owner = await addOwner(addUser);
  await openEdit(page, owner);
  await page.getByLabel('Project Name').fill('');
  await page.getByLabel('Location').fill('');
  await page.getByRole('button', { name: 'Save Changes' }).click();
  await expect(page.getByText(pm.name.required)).toBeVisible();
  await expect(page.getByText(pm.location.required)).toBeVisible();
  await expect(page).toHaveURL(`/projects/${owner.project.id}/edit`);
});

test('saving changes the project page; Back leaves without saving', async ({ page, addUser }) => {
  const owner = await addOwner(addUser);
  await openEdit(page, owner);
  await page.getByLabel('Project Name').fill('Changed and left');
  await page.getByRole('link', { name: 'Back', exact: true }).click();
  await expect(
    page.getByRole('heading', { level: 2, name: 'ABC Residential Tower' }),
  ).toBeVisible();

  await page.getByRole('link', { name: 'Edit Project' }).click();
  await page.getByLabel('Project Manager').fill('Priya Nair');
  await page.getByLabel('Status').selectOption('on_hold');
  await page.getByRole('button', { name: 'Save Changes' }).click();
  await expect(page).toHaveURL(`/projects/${owner.project.id}`);
  const info = page.locator('section', {
    has: page.getByRole('heading', { level: 3, name: 'Project Information' }),
  });
  await expect(info.getByText('Priya Nair')).toBeVisible();
  await expect(page.getByText('ON HOLD')).toBeVisible();
});
