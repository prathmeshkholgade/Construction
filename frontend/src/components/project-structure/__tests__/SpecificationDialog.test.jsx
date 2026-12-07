import { ERROR_CODES, projectStructureMessages as m } from '@construction/shared';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { AppRoutes } from '../../../routes/AppRoutes.jsx';
import { renderWithProviders } from '../../../test/renderWithProviders.jsx';
import { apiUrl, errorResponse, server } from '../../../test/server.js';
import { makeSession } from '../../../test/session.js';
import { makeStructure } from '../__fixtures__/structure.js';

const SPECS_PATH = '/projects/:id/structure/items/:itemId/specifications';

function answerSpecifications(respond) {
  const sent = [];
  server.use(
    http.put(apiUrl(SPECS_PATH), async ({ request, params }) => {
      const body = await request.json();
      sent.push({ itemId: Number(params.itemId), ...body });
      return respond(body, Number(params.itemId));
    }),
  );
  return sent;
}
const saved = (structure) => (body, itemId) =>
  HttpResponse.json({
    success: true,
    data: { ...structure.items.find(({ id }) => id === itemId), ...body },
  });

async function openMenu(itemName) {
  const structure = makeStructure();
  server.use(
    http.get(apiUrl('/projects/:id/structure'), () =>
      HttpResponse.json({ success: true, data: structure }),
    ),
  );
  renderWithProviders(<AppRoutes />, {
    path: '/projects/7/structure',
    preloadedState: {
      auth: makeSession({ permissions: ['projects.view', 'project_structure.manage'] }),
    },
  });
  const card = await screen.findByRole('region', { name: 'Project structure' });
  await userEvent.click(screen.getByRole('button', { name: 'Expand All' }));
  await userEvent.click(within(card).getByRole('button', { name: `Actions for ${itemName}` }));
  await userEvent.click(screen.getByRole('menuitem', { name: 'Add specification' }));
  return { card, structure };
}

test('an item with specifications: "Specifications", its rows numbered, the change saved and shown', async () => {
  const { card, structure } = await openMenu('Unit 101');
  const sent = answerSpecifications(saved(structure));
  const dialog = screen.getByRole('dialog', { name: 'Specifications' });
  expect(within(dialog).getByText('2 rows')).toBeVisible();
  expect(within(dialog).getByLabelText('Specification name 1')).toHaveValue('Type');
  expect(within(dialog).getByLabelText('Value 2')).toHaveValue('1250 sq.ft.');
  const save = within(dialog).getByRole('button', { name: 'Save' });
  expect(save).toBeDisabled();

  await userEvent.click(within(dialog).getByRole('button', { name: 'Remove specification 1' }));
  expect(within(dialog).getByText('1 row')).toBeVisible();
  expect(within(dialog).getByLabelText('Specification name 1')).toHaveValue('Area');
  await userEvent.click(within(dialog).getByRole('button', { name: 'Add Another Specification' }));
  await userEvent.type(within(dialog).getByLabelText('Specification name 2'), 'Facing');
  await userEvent.type(within(dialog).getByLabelText('Value 2'), 'East');
  await userEvent.click(save);

  expect(sent).toEqual([
    {
      itemId: 3,
      specifications: [
        { name: 'Area', value: '1250 sq.ft.' },
        { name: 'Facing', value: 'East' },
      ],
    },
  ]);
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  expect(await within(card).findByText('East')).toBeVisible();
  expect(within(card).queryByText('2BHK Residential')).not.toBeInTheDocument();
});

test('an item without specifications: "Add Specification", no rows until one is added', async () => {
  const { structure } = await openMenu('Tower B');
  const sent = answerSpecifications(saved(structure));
  const dialog = screen.getByRole('dialog', { name: 'Add Specification' });
  expect(within(dialog).queryByLabelText('Specification name 1')).not.toBeInTheDocument();
  await userEvent.click(within(dialog).getByRole('button', { name: 'Add Specification' }));
  expect(within(dialog).getByText('1 row')).toBeVisible();
  await userEvent.type(within(dialog).getByLabelText('Specification name 1'), 'Floors');
  await userEvent.type(within(dialog).getByLabelText('Value 1'), '12');
  await userEvent.click(within(dialog).getByRole('button', { name: 'Save' }));
  expect(sent[0].specifications).toEqual([{ name: 'Floors', value: '12' }]);
});

test('each row shows its shared message, the duplicate name on the later row', async () => {
  const { structure } = await openMenu('Unit 101');
  const sent = answerSpecifications(saved(structure));
  const dialog = screen.getByRole('dialog', { name: 'Specifications' });
  await userEvent.click(within(dialog).getByRole('button', { name: 'Add Another Specification' }));
  await userEvent.type(within(dialog).getByLabelText('Specification name 3'), 'TYPE');
  await userEvent.clear(within(dialog).getByLabelText('Value 2'));
  await userEvent.click(within(dialog).getByRole('button', { name: 'Save' }));

  expect(within(dialog).getByLabelText('Specification name 3')).toHaveAccessibleDescription(
    m.specificationName.taken,
  );
  expect(within(dialog).getByLabelText('Value 2')).toHaveAccessibleDescription(
    m.specificationValue.required,
  );
  expect(within(dialog).getByLabelText('Value 3')).toHaveAccessibleDescription(
    m.specificationValue.required,
  );
  expect(within(dialog).getByLabelText('Specification name 1')).not.toHaveAccessibleDescription();
  expect(sent).toEqual([]);
});

test('API errors: a row error under its field, others in the alert', async () => {
  await openMenu('Unit 101');
  let answerWith = () =>
    errorResponse(ERROR_CODES.VALIDATION_ERROR, {
      'specifications.1.name': [m.specificationName.taken],
    });
  answerSpecifications(() => answerWith());
  const dialog = screen.getByRole('dialog', { name: 'Specifications' });
  await userEvent.type(within(dialog).getByLabelText('Value 1'), ' X');
  await userEvent.click(within(dialog).getByRole('button', { name: 'Save' }));
  expect(await within(dialog).findByText(m.specificationName.taken)).toBeVisible();
  expect(within(dialog).getByLabelText('Specification name 2')).toHaveAccessibleDescription(
    m.specificationName.taken,
  );

  answerWith = () => errorResponse(ERROR_CODES.NOT_FOUND);
  await userEvent.click(within(dialog).getByRole('button', { name: 'Save' }));
  expect(await within(dialog).findByText(ERROR_CODES.NOT_FOUND.message)).toBeVisible();
});
