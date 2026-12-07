import { ERROR_CODES, projectStructureMessages as m } from '@construction/shared';
import { createEvent, fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { AppRoutes } from '../../../routes/AppRoutes.jsx';
import { renderWithProviders } from '../../../test/renderWithProviders.jsx';
import { apiUrl, errorResponse, server } from '../../../test/server.js';
import { makeSession } from '../../../test/session.js';
import { makeStructure } from '../__fixtures__/structure.js';

const TOP = /^(Tower A|Tower B|Clubhouse)$/;
const order = (card) =>
  within(card)
    .getAllByText(TOP)
    .map((el) => el.textContent);

/** Answers PATCH .../position with the order the API would give, after `wait` if given. */
function answerMove(structure, { wait, fail } = {}) {
  const sent = [];
  server.use(
    http.patch(
      apiUrl('/projects/:id/structure/items/:itemId/position'),
      async ({ request, params }) => {
        const { position } = await request.json();
        const itemId = Number(params.itemId);
        sent.push({ itemId, position });
        if (wait) await wait;
        if (fail) return fail();
        const item = structure.items.find(({ id }) => id === itemId);
        const ids = structure.items
          .filter(({ parentId }) => parentId === item.parentId)
          .map(({ id }) => id)
          .filter((id) => id !== itemId);
        ids.splice(position - 1, 0, itemId);
        return HttpResponse.json({
          success: true,
          data: { parentId: item.parentId, itemIds: ids },
        });
      },
    ),
  );
  return sent;
}
async function open(path = '/projects/7/structure', structure = makeStructure()) {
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
  return { card: await screen.findByRole('region', { name: 'Project structure' }), structure };
}

test('Move down with the keyboard: the row moves at once and keeps the API order', async () => {
  const { card, structure } = await open();
  let release;
  const sent = answerMove(structure, { wait: new Promise((resolve) => (release = resolve)) });

  within(card).getByRole('button', { name: 'Actions for Tower A' }).focus();
  await userEvent.keyboard('{Enter}');
  const moveDown = screen.getByRole('menuitem', { name: 'Move down' });
  moveDown.focus();
  await userEvent.keyboard('{Enter}');

  expect(sent).toEqual([{ itemId: 1, position: 2 }]);
  expect(order(card)).toEqual(['Tower B', 'Tower A', 'Clubhouse']);
  release();
  await screen.findByRole('button', { name: 'Actions for Tower A' });
  expect(order(card)).toEqual(['Tower B', 'Tower A', 'Clubhouse']);
});

test('Move up on the last item', async () => {
  const { card, structure } = await open();
  const sent = answerMove(structure);
  await userEvent.click(within(card).getByRole('button', { name: 'Actions for Clubhouse' }));
  expect(screen.queryByRole('menuitem', { name: 'Move down' })).not.toBeInTheDocument();
  await userEvent.click(screen.getByRole('menuitem', { name: 'Move up' }));
  expect(sent).toEqual([{ itemId: 10, position: 2 }]);
  expect(order(card)).toEqual(['Tower A', 'Clubhouse', 'Tower B']);
});

test('a failed move goes back and says why, until Dismiss', async () => {
  const { card, structure } = await open();
  answerMove(structure, {
    fail: () => errorResponse(ERROR_CODES.VALIDATION_ERROR, { position: [m.positionOutOfRange] }),
  });
  await userEvent.click(within(card).getByRole('button', { name: 'Actions for Tower B' }));
  await userEvent.click(screen.getByRole('menuitem', { name: 'Move up' }));

  const alert = await screen.findByRole('alert');
  expect(alert).toHaveTextContent('The item could not be moved.');
  expect(alert).toHaveTextContent(ERROR_CODES.VALIDATION_ERROR.message);
  expect(order(card)).toEqual(['Tower A', 'Tower B', 'Clubhouse']);
  await userEvent.click(within(alert).getByRole('button', { name: 'Dismiss' }));
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
});

test('drag in the editor: dropped on a sibling, the move is saved', async () => {
  const structure = makeStructure({ status: 'draft', publishedAt: null });
  const { card } = await open('/projects/7/structure/edit', structure);
  const sent = answerMove(structure);
  const row = (name) => within(card).getByText(name).closest('[draggable="true"]');
  const dataTransfer = { setData: () => {}, effectAllowed: '' };

  fireEvent(row('Clubhouse'), createEvent.dragStart(row('Clubhouse'), { dataTransfer }));
  fireEvent.dragOver(row('Tower A'), { dataTransfer });
  fireEvent.drop(row('Tower A'), { dataTransfer });

  expect(order(card)).toEqual(['Clubhouse', 'Tower A', 'Tower B']);
  await waitFor(() => expect(sent).toEqual([{ itemId: 10, position: 1 }]));
});
