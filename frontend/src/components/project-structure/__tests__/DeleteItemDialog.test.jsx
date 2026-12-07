import { ERROR_CODES } from '@construction/shared';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { AppRoutes } from '../../../routes/AppRoutes.jsx';
import { renderWithProviders } from '../../../test/renderWithProviders.jsx';
import { apiUrl, errorResponse, server } from '../../../test/server.js';
import { makeSession } from '../../../test/session.js';
import { makeStructure } from '../__fixtures__/structure.js';

const DELETE_PATH = '/projects/:id/structure/items/:itemId';

function answerDelete(respond = () => HttpResponse.json({ success: true, data: {} })) {
  const sent = [];
  server.use(
    http.delete(apiUrl(DELETE_PATH), ({ params }) => {
      sent.push(Number(params.itemId));
      return respond();
    }),
  );
  return sent;
}

async function openDelete(itemName) {
  server.use(
    http.get(apiUrl('/projects/:id/structure'), () =>
      HttpResponse.json({ success: true, data: makeStructure() }),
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
  await userEvent.click(screen.getByRole('menuitem', { name: 'Delete' }));
  return { card, dialog: screen.getByRole('dialog', { name: 'Delete item?' }) };
}

const pills = (dialog) =>
  within(dialog)
    .getAllByRole('listitem')
    .map((li) => li.textContent.replace('•', ''));

test('names the item, the items below it, and counts per item type what is removed', async () => {
  const { dialog } = await openDelete('Tower A');
  expect(dialog).toHaveTextContent("You are about to delete 'Tower A'.");
  expect(dialog).toHaveTextContent(
    'This item contains 2 items directly below it (Floor 01, Floor 02) and 4 items below those. Deleting it removes all of them from the structure.',
  );
  expect(pills(dialog)).toEqual(['1 Tower', '2 Floors', '4 Units']);
});

test('an item with nothing below it', async () => {
  const { dialog } = await openDelete('Unit 103');
  expect(dialog).toHaveTextContent('This item has no items below it.');
  expect(pills(dialog)).toEqual(['1 Unit']);
});

test('Delete removes the branch, and the tree and counts update', async () => {
  const { card, dialog } = await openDelete('Floor 01');
  const sent = answerDelete();
  expect(pills(dialog)).toEqual(['1 Floor', '3 Units']);
  await userEvent.click(within(dialog).getByRole('button', { name: 'Delete' }));

  expect(sent).toEqual([2]);
  expect(await screen.findByText('6 Nodes Total')).toBeVisible();
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  expect(within(card).queryByText('Floor 01')).not.toBeInTheDocument();
  expect(within(card).queryByText('Unit 101')).not.toBeInTheDocument();
  expect(within(card).getByText('Unit 201')).toBeVisible();
});

test('a failed delete keeps the item and says why in the dialog', async () => {
  const { card, dialog } = await openDelete('Tower B');
  answerDelete(() => errorResponse(ERROR_CODES.NOT_FOUND));
  await userEvent.click(within(dialog).getByRole('button', { name: 'Delete' }));
  expect(await within(dialog).findByText(ERROR_CODES.NOT_FOUND.message)).toBeVisible();
  expect(within(dialog).getByRole('button', { name: 'Delete' })).toBeEnabled();
  expect(within(card).getByText('Tower B')).toBeVisible();
});

test('Cancel closes without deleting', async () => {
  const { card, dialog } = await openDelete('Clubhouse');
  const sent = answerDelete();
  await userEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  expect(sent).toEqual([]);
  expect(within(card).getByText('Clubhouse')).toBeVisible();
});
