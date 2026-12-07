import { projectStructureMessages as m } from '@construction/shared';
import { checkLook, sizes } from '../../fixtures/checkLook.js';
import { expect, PASSWORD, test } from '../../fixtures/projectStructure.js';
import { LoginPage } from '../../pages/auth/Login.page.js';

// The Project Structure journey (PSTR-017) against the API and the _test database.

async function logIn(page, user) {
  const login = new LoginPage(page);
  await login.open();
  await login.logIn(user.email, PASSWORD);
  await expect(page).toHaveURL('/projects');
}
const treeOf = (page) => page.getByRole('region', { name: 'Project structure' });
const dialogOf = (page, name) => page.getByRole('dialog', { name });
const label = (scope, text) => scope.getByLabel(text, { exact: true });

async function addLevel(page, opener, { itemType, name, code }) {
  await opener.click();
  const dialog = page.locator('dialog[open]');
  await label(dialog, 'Item type').fill(itemType);
  await label(dialog, 'Name').fill(name);
  await label(dialog, 'Code').fill(code);
  await dialog.getByRole('button', { name: 'Add Level' }).click();
  return dialog;
}
async function openMenu(page, itemName, action) {
  await treeOf(page)
    .getByRole('button', { name: `Actions for ${itemName}` })
    .click();
  await page.getByRole('menuitem', { name: action }).click();
}
const floors = (page) =>
  treeOf(page)
    .getByText(/^Floor 0\d$/)
    .allTextContents();

test('build, change and publish a structure, with the screens checked', async ({
  page,
  addProject,
}) => {
  test.setTimeout(240_000);
  const { owner, project } = await addProject({ name: 'ABC Residential Tower' });
  const structurePath = `/projects/${project.id}/structure`;
  await logIn(page, owner);

  // Empty state (Figma 2019:36053).
  await page.goto(structurePath);
  await expect(page.getByRole('heading', { name: 'Build your project structure' })).toBeVisible();
  for (const size of sizes(786)) {
    await checkLook(page, 'structure-empty', size, { canScroll: size[0] < 1024 });
  }
  await page.setViewportSize({ width: 1440, height: 840 });
  await page.getByRole('link', { name: 'Create Project Structure' }).click();
  await expect(page).toHaveURL(`${structurePath}/edit`);
  // The sidebar keeps "Project Structure" marked on the editor (project module's AppSidebar).
  await expect(page.getByRole('link', { name: 'Project Structure' })).toHaveAttribute(
    'aria-current',
    'page',
  );
  const tree = treeOf(page);

  // Add a level 1 item.
  const added = await addLevel(page, tree.getByRole('button', { name: 'Add Level', exact: true }), {
    itemType: 'Tower',
    name: 'Tower A',
    code: 'T-A',
  });
  await expect(added).toBeHidden();
  await expect(tree.getByText('Tower A')).toBeVisible();

  // Generate two floors under it.
  await tree.getByRole('button', { name: 'Generate under Tower A' }).click();
  const generate = dialogOf(page, 'Generate Project Structure');
  const card = generate.getByRole('region', { name: 'Level 2' });
  await label(card, 'Item type').fill('Floor');
  await label(card, 'Node quantity').fill('2');
  await label(card, 'Prefix').fill('FL');
  await expect(card.getByText('FL-01 · FL-02')).toBeVisible();
  await expect(generate.getByText('Creates 2 items under Tower A.')).toBeVisible();
  await generate.getByRole('button', { name: 'Generate Structure' }).click();
  await dialogOf(page, 'Structure Generated').click();
  await expect(tree.getByText('Floor 02')).toBeVisible();

  // Edit, then a specification.
  await tree.getByRole('button', { name: 'Edit Tower A' }).click();
  const edit = dialogOf(page, 'Edit Level');
  await label(edit, 'Name').fill('Tower Alpha');
  await edit.getByRole('button', { name: 'Save Changes' }).click();
  await expect(tree.getByText('Tower Alpha')).toBeVisible();

  await openMenu(page, 'Floor 01', 'Add specification');
  const specs = dialogOf(page, 'Add Specification');
  await specs.getByRole('button', { name: 'Add Specification' }).click();
  await label(specs, 'Specification name 1').fill('Area');
  await label(specs, 'Value 1').fill('1200 sq.ft.');
  await specs.getByRole('button', { name: 'Save' }).click();
  await expect(tree.getByText('1200 sq.ft.')).toBeVisible();

  // Reorder; the order is saved.
  await openMenu(page, 'Floor 02', 'Move up');
  await expect.poll(() => floors(page)).toEqual(['Floor 02', 'Floor 01']);
  await page.reload();
  await expect.poll(() => floors(page)).toEqual(['Floor 02', 'Floor 01']);

  // Delete, after the confirmation names the item.
  await openMenu(page, 'Floor 01', 'Delete');
  const remove = dialogOf(page, 'Delete item?');
  await expect(remove).toContainText("You are about to delete 'Floor 01'.");
  await expect(remove).toContainText('This item has no items below it.');
  await remove.getByRole('button', { name: 'Delete' }).click();
  await expect(tree.getByText('Floor 01')).toBeHidden();

  // Editor with items (Figma 2019:36237).
  for (const size of sizes(840)) {
    await checkLook(page, 'structure-editor', size, { canScroll: true });
  }

  // Publish.
  await page.setViewportSize({ width: 1440, height: 840 });
  await page.getByRole('button', { name: 'Publish Structure' }).click();
  await dialogOf(page, 'Publish the structure?').getByRole('button', { name: 'Publish' }).click();
  await expect(page).toHaveURL(structurePath);
  await expect(page.getByRole('status').filter({ hasText: 'Structure published.' })).toBeVisible();
  await expect(page.getByText('Hierarchy is published.')).toBeVisible();

  // Published structure (Figma 2019:35588); after a reload the message is gone.
  await page.reload();
  await expect(page.getByText('Tower Alpha')).toBeVisible();
  await expect(page.getByText('Structure published.')).toBeHidden();
  for (const size of sizes(892)) {
    await checkLook(page, 'structure-published', size, { canScroll: true });
  }
});

test('a Member sees the published structure without buttons, and no draft', async ({
  page,
  addProject,
  addMember,
  addStructure,
}) => {
  const { owner, organization, project } = await addProject({ name: 'Lake View' });
  const draft = await addProject({ name: 'River Side' }, { owner, organization });
  await addStructure(project, owner, {
    published: true,
    items: [['Tower', 'Tower A', 'T-A', [['Floor', 'Floor 01', 'FL-01']]]],
  });
  await addStructure(draft.project, owner, {
    items: [['Tower', 'Draft Tower', 'D-1']],
  });
  const member = await addMember(organization, 'Member');
  await logIn(page, member);

  await page.goto(`/projects/${project.id}/structure`);
  await expect(page.getByText('Floor 01')).toBeVisible();
  await expect(page.getByText('Hierarchy is published.')).toBeVisible();
  await expect(page.getByRole('button', { name: /^Actions for / })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Add Level' })).toHaveCount(0);
  await expect(page.getByText('Drag to reorder')).toBeHidden();

  // The editor is not for a Member.
  await page.goto(`/projects/${project.id}/structure/edit`);
  await expect(page).toHaveURL(`/projects/${project.id}/structure`);
  await expect(page.getByRole('button', { name: 'Publish Structure' })).toHaveCount(0);

  // A draft, even with items, is not shown: only the empty state without the button.
  await page.goto(`/projects/${draft.project.id}/structure`);
  await expect(page.getByRole('heading', { name: 'Build your project structure' })).toBeVisible();
  await expect(page.getByText('Draft Tower')).toBeHidden();
  await expect(page.getByText('The project structure has not been published yet.')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Create Project Structure' })).toHaveCount(0);
});

test('each form shows the shared message, the API’s ones included', async ({
  page,
  addProject,
}) => {
  const { owner, project } = await addProject();
  await logIn(page, owner);
  await page.goto(`/projects/${project.id}/structure/edit`);
  const tree = treeOf(page);

  // Publish without items: the API's publishEmpty.
  await page.getByRole('button', { name: 'Publish Structure' }).click();
  const publish = dialogOf(page, 'Publish the structure?');
  await publish.getByRole('button', { name: 'Publish' }).click();
  await expect(publish.getByText(m.publishEmpty)).toBeVisible();
  await publish.getByRole('button', { name: 'Cancel' }).click();

  // Add Level: the API's code.taken under Code.
  await addLevel(page, tree.getByRole('button', { name: 'Add Level', exact: true }), {
    itemType: 'Tower',
    name: 'Tower 01',
    code: 'T-01',
  });
  await expect(tree.getByText('Tower 01')).toBeVisible();
  const second = await addLevel(page, tree.getByRole('button', { name: 'Add Level 1' }), {
    itemType: 'Tower',
    name: 'Tower B',
    code: 'T-01',
  });
  await expect(second.getByText(m.code.taken)).toBeVisible();
  await expect(label(second, 'Code')).toHaveAccessibleDescription(m.code.taken);
  await second.getByRole('button', { name: 'Cancel' }).click();

  // Specifications: the shared messages under their fields.
  await openMenu(page, 'Tower 01', 'Add specification');
  const specs = dialogOf(page, 'Add Specification');
  await specs.getByRole('button', { name: 'Add Specification' }).click();
  await label(specs, 'Specification name 1').fill('Area');
  await specs.getByRole('button', { name: 'Save' }).click();
  await expect(label(specs, 'Value 1')).toHaveAccessibleDescription(m.specificationValue.required);
  await expect(specs.getByText(m.specificationValue.required)).toBeVisible();
  await specs.getByRole('button', { name: 'Cancel' }).click();

  // Generate: a field message, then the API's clash of codes.
  await tree.getByRole('button', { name: 'Generate under the project root' }).click();
  const generate = dialogOf(page, 'Generate Project Structure');
  await label(generate, 'Item type').fill('Tower');
  await label(generate, 'Node quantity').fill('0');
  await label(generate, 'Prefix').fill('T');
  await generate.getByRole('button', { name: 'Generate Structure' }).click();
  await expect(label(generate, 'Node quantity')).toHaveAccessibleDescription(m.quantity.invalid);
  await label(generate, 'Node quantity').fill('1');
  await generate.getByRole('button', { name: 'Generate Structure' }).click();
  await expect(
    dialogOf(page, 'Generate Project Structure').getByText(m.codesTaken(['T-01'])),
  ).toBeVisible();
});

test('the ⋯ menu stays open at 1280x720 in a tree taller than the window', async ({
  page,
  addProject,
  addStructure,
}) => {
  const { owner, project } = await addProject();
  const towers = Array.from({ length: 12 }, (_, i) => [
    'Tower',
    `Tower ${String(i + 1).padStart(2, '0')}`,
    `T-${i + 1}`,
  ]);
  await addStructure(project, owner, { published: true, items: towers });
  await page.setViewportSize({ width: 1280, height: 720 });
  await logIn(page, owner);
  await page.goto(`/projects/${project.id}/structure`);

  for (const name of ['Tower 01', 'Tower 08', 'Tower 12']) {
    const button = treeOf(page).getByRole('button', { name: `Actions for ${name}` });
    await button.scrollIntoViewIfNeeded();
    await button.click();
    await expect(page.getByRole('menu')).toBeVisible();
    await expect(page.getByRole('menuitem').first()).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('menu')).toBeHidden();
  }
});
