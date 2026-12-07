import { ERROR_CODES, projectStructureMessages as m } from '@construction/shared';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { AppRoutes } from '../../../routes/AppRoutes.jsx';
import { renderWithProviders } from '../../../test/renderWithProviders.jsx';
import { apiUrl, errorResponse, server } from '../../../test/server.js';
import { makeSession } from '../../../test/session.js';
import { makeStructure } from '../__fixtures__/structure.js';

const PERMISSIONS = ['projects.view', 'project_structure.manage'];
const draft = () => makeStructure({ status: 'draft', publishedAt: null });

function answerStructure(structure) {
  server.use(
    http.get(apiUrl('/projects/:id/structure'), () =>
      HttpResponse.json({ success: true, data: structure }),
    ),
  );
}
/** Records the bodies sent to an endpoint and answers with respond(body). */
function answer(method, path, respond) {
  const sent = [];
  server.use(
    http[method](apiUrl(path), async ({ request }) => {
      const body = await request.json();
      sent.push(body);
      return respond(body);
    }),
  );
  return sent;
}
const newItem = (body, id = 99) => ({
  id,
  level: 1,
  sequenceNumber: 9,
  wbsId: 'WBS-PRJ-001.9',
  ...body,
  specifications: body.specifications ?? [],
});

async function openEditor(structure = draft(), path = '/projects/7/structure/edit') {
  answerStructure(structure);
  renderWithProviders(<AppRoutes />, {
    path,
    preloadedState: { auth: makeSession({ permissions: PERMISSIONS }) },
  });
  return screen.findByRole('region', { name: 'Project structure' });
}
const dialog = (name) => screen.getByRole('dialog', { name });
const fill = async (scope, values) => {
  for (const [label, value] of Object.entries(values)) {
    const input = within(scope).getByLabelText(label);
    await userEvent.clear(input);
    if (value) await userEvent.type(input, value);
  }
};

test('Add Level 1: fields with counters, the button waits for every field, the item is added last', async () => {
  const sent = answer('post', '/projects/:id/structure/items', (body) =>
    HttpResponse.json({ success: true, data: newItem(body) }, { status: 201 }),
  );
  const card = await openEditor();
  await userEvent.click(within(card).getByRole('button', { name: 'Add Level 1' }));

  const add = dialog('Add Level');
  expect(within(add).getByText('Create a new level in your project hierarchy.')).toBeVisible();
  expect(within(add).getAllByText('0 / 60')).toHaveLength(3);
  const button = within(add).getByRole('button', { name: 'Add Level' });
  expect(button).toBeDisabled();
  await fill(add, { 'Item type': 'Tower', Name: 'Tower C' });
  expect(within(add).getByText('7 / 60')).toBeVisible();
  expect(button).toBeDisabled();
  await fill(add, { Code: 'T-C' });
  await userEvent.click(button);

  expect(sent).toEqual([
    { parentId: null, itemType: 'Tower', name: 'Tower C', code: 'T-C', specifications: [] },
  ]);
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  const names = within(card)
    .getAllByText(/^(Tower A|Tower B|Clubhouse|Tower C)$/)
    .map((el) => el.textContent);
  expect(names).toEqual(['Tower A', 'Tower B', 'Clubhouse', 'Tower C']);
});

test('Add Level 3 under a floor, with specifications; the floor opens to show it', async () => {
  const sent = answer('post', '/projects/:id/structure/items', (body) =>
    HttpResponse.json({ success: true, data: newItem({ ...body, level: 3 }) }, { status: 201 }),
  );
  const card = await openEditor();
  await userEvent.click(within(card).getAllByRole('button', { name: 'Add Level 3' })[0]);
  const add = dialog('Add Level 3');

  await fill(add, { 'Item type': 'Unit', Name: 'Unit 104', Code: 'U-104' });
  await userEvent.click(within(add).getByRole('button', { name: 'Add Specification' }));
  await fill(add, { 'Specification name 1': 'Type', 'Value 1': '2BHK' });
  await userEvent.click(within(add).getByRole('button', { name: 'Add Level' }));

  expect(sent[0]).toEqual({
    parentId: 2,
    itemType: 'Unit',
    name: 'Unit 104',
    code: 'U-104',
    specifications: [{ name: 'Type', value: '2BHK' }],
  });
  expect(await within(card).findByText('Unit 104')).toBeVisible();
  expect(within(card).getByText('Unit 101')).toBeVisible();
});

test('the shared messages show under their fields, from the form and from the API', async () => {
  answer('post', '/projects/:id/structure/items', () =>
    errorResponse(ERROR_CODES.VALIDATION_ERROR, { code: [m.code.taken] }),
  );
  const card = await openEditor();
  await userEvent.click(within(card).getByRole('button', { name: 'Add Level 1' }));
  const add = dialog('Add Level');

  await fill(add, { 'Item type': 'T'.repeat(61), Name: 'Tower C', Code: 'T-A' });
  await userEvent.click(within(add).getByRole('button', { name: 'Add Level' }));
  expect(within(add).getByLabelText('Item type')).toHaveAccessibleDescription(m.itemType.max);

  await fill(add, { 'Item type': 'Tower' });
  await userEvent.click(within(add).getByRole('button', { name: 'Add Level' }));
  expect(await within(add).findByText(m.code.taken)).toBeVisible();
  expect(within(add).getByLabelText('Code')).toHaveAccessibleDescription(m.code.taken);
  expect(within(add).getByLabelText('Item type')).not.toHaveAccessibleDescription();
});

test.each([
  ['tooDeep', m.tooDeep],
  ['tooManyItems', m.tooManyItems],
])('a 409 (%s) shows its message in the alert and keeps the dialog open', async (_, message) => {
  answer('post', '/projects/:id/structure/items', () =>
    errorResponse({ ...ERROR_CODES.CONFLICT, message }),
  );
  const card = await openEditor();
  await userEvent.click(within(card).getByRole('button', { name: 'Add Level 1' }));
  const add = dialog('Add Level');
  await fill(add, { 'Item type': 'Tower', Name: 'Tower C', Code: 'T-C' });
  await userEvent.click(within(add).getByRole('button', { name: 'Add Level' }));
  expect(await within(add).findByRole('alert')).toHaveTextContent(message);
});

test('while saving, the button is busy and Cancel waits', async () => {
  let release;
  answer(
    'post',
    '/projects/:id/structure/items',
    (body) =>
      new Promise((resolve) => {
        release = () =>
          resolve(HttpResponse.json({ success: true, data: newItem(body) }, { status: 201 }));
      }),
  );
  const card = await openEditor();
  await userEvent.click(within(card).getByRole('button', { name: 'Add Level 1' }));
  const add = dialog('Add Level');
  await fill(add, { 'Item type': 'Tower', Name: 'Tower C', Code: 'T-C' });
  await userEvent.click(within(add).getByRole('button', { name: 'Add Level' }));
  expect(within(add).getByRole('button', { name: 'Add Level' })).toHaveAttribute('aria-busy');
  expect(within(add).getByRole('button', { name: 'Cancel' })).toBeDisabled();
  release();
  expect(await within(card).findByText('Tower C')).toBeVisible();
});

test('Cancel closes without sending', async () => {
  const sent = answer('post', '/projects/:id/structure/items', () => HttpResponse.json({}));
  const card = await openEditor();
  await userEvent.click(within(card).getByRole('button', { name: 'Add Level 1' }));
  await fill(dialog('Add Level'), { 'Item type': 'Tower' });
  await userEvent.click(within(dialog('Add Level')).getByRole('button', { name: 'Cancel' }));
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  expect(sent).toEqual([]);
});

test('Edit Level: filled in, Save Changes waits for a change, the row is updated', async () => {
  const sent = answer('put', '/projects/:id/structure/items/:itemId', (body) =>
    HttpResponse.json({ success: true, data: { ...draft().items[0], ...body } }),
  );
  const card = await openEditor();
  await userEvent.click(within(card).getByRole('button', { name: 'Edit Tower A' }));

  const edit = dialog('Edit Level');
  expect(within(edit).getByText('Update the details of this item.')).toBeVisible();
  expect(within(edit).getByLabelText('Item type')).toHaveValue('Tower');
  expect(within(edit).getByLabelText('Name')).toHaveValue('Tower A');
  expect(within(edit).getByLabelText('Code')).toHaveValue('T-A');
  expect(within(edit).queryByRole('button', { name: 'Add Specification' })).not.toBeInTheDocument();
  const save = within(edit).getByRole('button', { name: 'Save Changes' });
  expect(save).toBeDisabled();

  await fill(edit, { Name: 'Tower North' });
  await userEvent.click(save);
  expect(sent).toEqual([{ itemType: 'Tower', name: 'Tower North', code: 'T-A' }]);
  expect(await within(card).findByText('Tower North')).toBeVisible();
  expect(within(card).queryByText('Tower A')).not.toBeInTheDocument();
});

test('the ⋯ menu of the published page opens the same dialogs', async () => {
  await openEditor(makeStructure(), '/projects/7/structure');
  const card = screen.getByRole('region', { name: 'Project structure' });
  await userEvent.click(within(card).getByRole('button', { name: 'Actions for Tower B' }));
  await userEvent.click(screen.getByRole('menuitem', { name: 'Edit' }));
  expect(within(dialog('Edit Level')).getByLabelText('Name')).toHaveValue('Tower B');
  await userEvent.click(within(dialog('Edit Level')).getByRole('button', { name: 'Cancel' }));

  await userEvent.click(within(card).getByRole('button', { name: 'Actions for Tower B' }));
  await userEvent.click(screen.getByRole('menuitem', { name: 'Add Level' }));
  expect(dialog('Add Level 2')).toBeVisible();
  await userEvent.click(within(dialog('Add Level 2')).getByRole('button', { name: 'Close' }));
  await userEvent.click(within(card).getByRole('button', { name: 'Add Level' }));
  expect(dialog('Add Level')).toBeVisible();
});
