import { milestoneMessages as m } from '@construction/shared';
import { createMilestone } from '../../../backend/src/test/factories.js';
import { checkLook } from '../../fixtures/checkLook.js';
import { addOwner, openProject, openRowMenu } from '../../fixtures/project.js';
import { expect, test } from '../../fixtures/test.js';

const milestoneTable = (page) =>
  page.locator('section', { has: page.getByRole('heading', { level: 3, name: 'Milestone' }) });

test('the Add Milestone dialog matches Figma and adds a milestone', async ({ page, addUser }) => {
  const owner = await addOwner(addUser);
  await openProject(page, owner.user, owner.project);
  await page.getByRole('button', { name: 'Add Milestones' }).click();
  const dialog = page.getByRole('dialog', { name: 'Add Milestone' });
  await expect(dialog.getByLabel('Status')).toHaveValue('upcoming');
  // Figma 2019:35491 is a 460 px dialog; checked over the 1440 page and on a phone.
  for (const size of [
    [1440, 900],
    [375, 812],
  ]) {
    await checkLook(page, 'add-milestone', size, { canScroll: true });
  }

  await dialog.getByRole('button', { name: 'Add Milestone' }).click();
  await expect(dialog.getByText(m.name.required)).toBeVisible();
  await expect(dialog.getByText(m.plannedDate.invalid)).toBeVisible();

  await dialog.getByLabel('Milestone Name').fill('Foundation Completion');
  await dialog.getByLabel('Planned Start').fill('2999-11-30');
  await dialog.getByRole('checkbox', { name: /Critical Path Gate/ }).check();
  await dialog.getByRole('button', { name: 'Add Milestone' }).click();
  await expect(dialog).toBeHidden();
  const row = milestoneTable(page).getByRole('row', { name: /Foundation Completion/ });
  await expect(row).toContainText('GATE-01');
  await expect(row.getByRole('img', { name: 'Critical path gate' })).toBeVisible();
  await expect(row).toContainText('30 Nov 2999');
});

test('Completed needs an actual date; Edit keeps the gate code; Delete asks first', async ({
  page,
  addUser,
}) => {
  const owner = await addOwner(addUser);
  await createMilestone(undefined, owner.project, {
    gateNumber: 1,
    name: 'Foundation Completion',
    plannedDate: '2026-01-15',
  });
  await owner.project.update({ lastGateNumber: 1 });
  await openProject(page, owner.user, owner.project);

  await openRowMenu(page, 'Actions for Foundation Completion');
  await page.getByRole('menuitem', { name: 'Edit' }).click();
  const edit = page.getByRole('dialog', { name: 'Edit Milestone' });
  await expect(edit).toContainText('GATE-01');
  await expect(edit.getByLabel('Actual Date')).toHaveCount(0);
  await edit.getByLabel('Status').selectOption('completed');
  await edit.getByRole('button', { name: 'Save Changes' }).click();
  await expect(edit.getByText(m.actualDate.required)).toBeVisible();
  await edit.getByLabel('Actual Date').fill('2026-01-20');
  await edit.getByRole('button', { name: 'Save Changes' }).click();
  await expect(edit).toBeHidden();
  const row = milestoneTable(page).getByRole('row', { name: /Foundation Completion/ });
  await expect(row).toContainText('GATE-01');
  await expect(row).toContainText('20 Jan 2026');
  await expect(row).toContainText('COMPLETED');

  await openRowMenu(page, 'Actions for Foundation Completion');
  await page.getByRole('menuitem', { name: 'Delete' }).click();
  await page
    .getByRole('dialog', { name: 'Delete Foundation Completion (GATE-01)?' })
    .getByRole('button', { name: 'Delete' })
    .click();
  await expect(page.getByRole('heading', { name: 'No Milestone Added' })).toBeVisible();
});
