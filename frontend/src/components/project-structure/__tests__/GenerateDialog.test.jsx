import { ERROR_CODES, projectStructureMessages as m } from '@construction/shared';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { AppRoutes } from '../../../routes/AppRoutes.jsx';
import { renderWithProviders } from '../../../test/renderWithProviders.jsx';
import { apiUrl, errorResponse, server } from '../../../test/server.js';
import { makeSession } from '../../../test/session.js';
import { makeStructure } from '../__fixtures__/structure.js';

const EMPTY = makeStructure({
  status: 'draft',
  publishedAt: null,
  items: [],
  itemCount: 0,
  levelCount: 0,
});

/** Answers POST .../generate; `wait` holds the answer. Returns the bodies sent. */
function answerGenerate(respond, { wait } = {}) {
  const sent = [];
  server.use(
    http.post(apiUrl('/projects/:id/structure/generate'), async ({ request }) => {
      sent.push(await request.json());
      if (wait) await wait;
      return respond();
    }),
  );
  return sent;
}
async function open(structure, path = '/projects/7/structure/edit') {
  server.use(
    http.get(apiUrl('/projects/:id/structure'), () =>
      HttpResponse.json({ success: true, data: structure }),
    ),
  );
  renderWithProviders(<AppRoutes />, {
    path,
    preloadedState: {
      auth: makeSession({ permissions: ['projects.view', 'project_structure.manage'] }),
    },
  });
  return screen.findByRole('region', { name: 'Project structure' });
}
async function fillLevel(dialog, n, { itemType, quantity, prefix }) {
  const card = within(dialog).getByRole('region', { name: `Level ${n}` });
  await userEvent.type(within(card).getByLabelText('Item type'), itemType);
  await userEvent.type(within(card).getByLabelText('Node quantity'), String(quantity));
  await userEvent.type(within(card).getByLabelText('Prefix'), prefix);
}

test('levels 1 to 3 from the root: add, the note at level 3, and remove the last', async () => {
  const card = await open(EMPTY);
  await userEvent.click(within(card).getByRole('button', { name: 'Generate' }));
  const dialog = screen.getByRole('dialog', { name: 'Generate Project Structure' });
  expect(
    within(dialog)
      .getAllByRole('region')
      .map((r) => r.getAttribute('aria-label')),
  ).toEqual(['Level 1']);
  expect(within(dialog).queryByRole('button', { name: /Remove level/ })).not.toBeInTheDocument();

  await userEvent.click(within(dialog).getByRole('button', { name: 'Add Hierarchy Level (L2)' }));
  await userEvent.click(within(dialog).getByRole('button', { name: 'Add Hierarchy Level (L3)' }));
  expect(within(dialog).getAllByRole('region')).toHaveLength(3);
  expect(
    within(dialog).queryByRole('button', { name: /Add Hierarchy Level/ }),
  ).not.toBeInTheDocument();
  expect(dialog).toHaveTextContent('A maximum of 3 hierarchy levels can be created per structure.');
  expect(within(dialog).getByText('Root Container')).toBeVisible();
  expect(within(dialog).getByText('Terminal Nodes')).toBeVisible();

  expect(within(dialog).queryByRole('button', { name: 'Remove level 2' })).not.toBeInTheDocument();
  await userEvent.click(within(dialog).getByRole('button', { name: 'Remove level 3' }));
  expect(within(dialog).getAllByRole('region')).toHaveLength(2);
  expect(within(dialog).getByRole('button', { name: 'Add Hierarchy Level (L3)' })).toBeVisible();
});

test('generate: total, waiting dialog, "Structure Generated", then the new items in the tree', async () => {
  const card = await open(EMPTY);
  let release;
  const generated = makeStructure({ status: 'draft', publishedAt: null });
  const sent = answerGenerate(
    () => HttpResponse.json({ success: true, data: generated }, { status: 201 }),
    {
      wait: new Promise((resolve) => (release = resolve)),
    },
  );
  await userEvent.click(within(card).getByRole('button', { name: 'Generate' }));
  const dialog = screen.getByRole('dialog', { name: 'Generate Project Structure' });
  await userEvent.click(within(dialog).getByRole('button', { name: 'Add Hierarchy Level (L2)' }));
  await userEvent.click(within(dialog).getByRole('button', { name: 'Add Hierarchy Level (L3)' }));
  await fillLevel(dialog, 1, { itemType: 'Process Area', quantity: 4, prefix: 'PA' });
  await fillLevel(dialog, 2, { itemType: 'Facility', quantity: 3, prefix: 'FAC' });
  await fillLevel(dialog, 3, { itemType: 'Unit', quantity: 5, prefix: 'EQ' });
  expect(dialog).toHaveTextContent('Creates 76 items.');
  expect(within(dialog).getByText('PA-01 · PA-02 · PA-03 · PA-04')).toBeVisible();

  await userEvent.click(within(dialog).getByRole('button', { name: 'Generate Structure' }));
  const waiting = await screen.findByRole('dialog', { name: 'Generating Project Structure' });
  expect(waiting).toHaveTextContent('Creating 76 items…');
  const level = (itemType, quantity, prefix) => ({
    itemType,
    quantity,
    prefix,
    numberFormat: 'two_digit',
    startAt: 1,
  });
  expect(sent).toEqual([
    {
      parentId: null,
      levels: [level('Process Area', 4, 'PA'), level('Facility', 3, 'FAC'), level('Unit', 5, 'EQ')],
    },
  ]);

  release();
  const done = await screen.findByRole('dialog', { name: 'Structure Generated' });
  expect(done).toHaveTextContent('Your project structure has been created successfully.');
  expect(within(card).getByText('Tower A')).toBeVisible();
  await userEvent.click(done);
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});

test('"Structure Generated" closes by itself', async () => {
  const card = await open(EMPTY);
  answerGenerate(() =>
    HttpResponse.json({ success: true, data: makeStructure({ status: 'draft' }) }, { status: 201 }),
  );
  await userEvent.click(within(card).getByRole('button', { name: 'Generate' }));
  const dialog = screen.getByRole('dialog', { name: 'Generate Project Structure' });
  await fillLevel(dialog, 1, { itemType: 'Tower', quantity: 2, prefix: 'T' });
  await userEvent.click(within(dialog).getByRole('button', { name: 'Generate Structure' }));
  await screen.findByRole('dialog', { name: 'Structure Generated' });
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument(), {
    timeout: 3000,
  });
});

test('on an item: the levels below it only, and its id sent', async () => {
  const card = await open(makeStructure({ status: 'draft', publishedAt: null }));
  const sent = answerGenerate(() =>
    HttpResponse.json({ success: true, data: makeStructure({ status: 'draft' }) }, { status: 201 }),
  );
  await userEvent.click(within(card).getByRole('button', { name: 'Generate under Tower B' }));
  const dialog = screen.getByRole('dialog', { name: 'Generate Project Structure' });
  expect(within(dialog).getByRole('region', { name: 'Level 2' })).toBeVisible();
  await userEvent.click(within(dialog).getByRole('button', { name: 'Add Hierarchy Level (L3)' }));
  expect(
    within(dialog).queryByRole('button', { name: /Add Hierarchy Level/ }),
  ).not.toBeInTheDocument();
  await userEvent.click(within(dialog).getByRole('button', { name: 'Remove level 3' }));
  await fillLevel(dialog, 2, { itemType: 'Floor', quantity: 3, prefix: 'FL' });
  expect(dialog).toHaveTextContent('Creates 3 items under Tower B.');
  await userEvent.click(within(dialog).getByRole('button', { name: 'Generate Structure' }));
  await screen.findByRole('dialog', { name: 'Structure Generated' });
  expect(sent[0].parentId).toBe(8);
});

test('more than 500 items: the shared message, nothing sent', async () => {
  const card = await open(EMPTY);
  const sent = answerGenerate(() => HttpResponse.json({ success: true, data: EMPTY }));
  await userEvent.click(within(card).getByRole('button', { name: 'Generate' }));
  const dialog = screen.getByRole('dialog', { name: 'Generate Project Structure' });
  await userEvent.click(within(dialog).getByRole('button', { name: 'Add Hierarchy Level (L2)' }));
  await fillLevel(dialog, 1, { itemType: 'Tower', quantity: 100, prefix: 'T' });
  await fillLevel(dialog, 2, { itemType: 'Floor', quantity: 5, prefix: 'FL' });
  expect(dialog).toHaveTextContent('Creates 600 items.');
  await userEvent.click(within(dialog).getByRole('button', { name: 'Generate Structure' }));
  expect(await within(dialog).findByText(m.levels.tooManyItems)).toBeVisible();
  expect(sent).toEqual([]);
});

test('field messages under their fields; a refusal in the alert, the values kept', async () => {
  const card = await open(EMPTY);
  const codes = ['T-01'];
  const sent = answerGenerate(() =>
    errorResponse({ ...ERROR_CODES.CONFLICT, message: m.codesTaken(codes) }),
  );
  await userEvent.click(within(card).getByRole('button', { name: 'Generate' }));
  const dialog = screen.getByRole('dialog', { name: 'Generate Project Structure' });
  await userEvent.click(within(dialog).getByRole('button', { name: 'Generate Structure' }));
  expect(within(dialog).getByLabelText('Prefix')).toHaveAccessibleDescription(m.prefix.required);
  expect(sent).toEqual([]);

  await fillLevel(dialog, 1, { itemType: 'Tower', quantity: 2, prefix: 'T' });
  await userEvent.click(within(dialog).getByRole('button', { name: 'Generate Structure' }));
  const back = await screen.findByRole('dialog', { name: 'Generate Project Structure' });
  expect(await within(back).findByText(m.codesTaken(codes))).toBeVisible();
  expect(within(back).getByLabelText('Item type')).toHaveValue('Tower');
  expect(sent).toHaveLength(1);
});
