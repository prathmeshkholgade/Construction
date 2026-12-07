import { ERROR_CODES, projectStructureMessages as m } from '@construction/shared';
import { http, HttpResponse } from 'msw';
import { makeStore } from '../../app/store.js';
import { makeStructure } from '../../components/project-structure/__fixtures__/structure.js';
import { REQUEST_STATUS } from '../../constants/requestStatus.js';
import { apiUrl, errorResponse, server } from '../../test/server.js';
import {
  addItem,
  deleteItem,
  editItem,
  generateItems,
  loadStructure,
  moveItem,
  publishStructure,
  saveSpecifications,
  selectMoveError,
  selectStructure,
  selectStructureState,
} from '../projectStructureSlice.js';

const PROJECT = 7;
const url = (path = '') => apiUrl(`/projects/${PROJECT}/structure${path}`);
const ok = (data, status = 200) => HttpResponse.json({ success: true, data }, { status });
const names = (store) => selectStructure(store.getState()).items.map(({ name }) => name);
const named = (store, name) => selectStructure(store.getState()).items.find((i) => i.name === name);

async function loadedStore(structure = makeStructure()) {
  server.use(http.get(url(), () => ok(structure)));
  const store = makeStore();
  await store.dispatch(loadStructure(PROJECT));
  return store;
}

test('loads the structure of a project', async () => {
  const store = await loadedStore();
  expect(selectStructureState(store.getState())).toMatchObject({
    projectId: PROJECT,
    status: REQUEST_STATUS.succeeded,
    error: null,
  });
  expect(selectStructure(store.getState()).itemCount).toBe(10);
});

test('a failed load keeps the error for the page', async () => {
  server.use(http.get(url(), () => errorResponse(ERROR_CODES.NOT_FOUND)));
  const store = makeStore();
  await store.dispatch(loadStructure(PROJECT));
  expect(selectStructureState(store.getState())).toMatchObject({
    status: REQUEST_STATUS.failed,
    error: { code: 'NOT_FOUND' },
  });
});

test('a new item is placed last among its siblings, with the counts updated', async () => {
  const store = await loadedStore();
  const towerB = named(store, 'Tower B');
  let sent;
  server.use(
    http.post(url('/items'), async ({ request }) => {
      sent = await request.json();
      return ok(
        { ...towerB, id: 50, parentId: towerB.id, level: 2, name: 'Floor B2', specifications: [] },
        201,
      );
    }),
  );
  const values = { parentId: towerB.id, itemType: 'Floor', name: 'Floor B2', code: 'FL-B2' };
  await store.dispatch(addItem({ projectId: PROJECT, values }));
  expect(sent).toEqual(values);
  expect(names(store).slice(-3)).toEqual(['Floor B1', 'Floor B2', 'Clubhouse']);
  expect(selectStructure(store.getState()).itemCount).toBe(11);
});

test('an edit and a specifications save replace the item', async () => {
  const store = await loadedStore();
  const towerA = named(store, 'Tower A');
  server.use(
    http.put(url(`/items/${towerA.id}`), () => ok({ ...towerA, name: 'Block A' })),
    http.put(url(`/items/${towerA.id}/specifications`), async ({ request }) =>
      ok({ ...towerA, name: 'Block A', ...(await request.json()) }),
    ),
  );
  await store.dispatch(
    editItem({
      projectId: PROJECT,
      itemId: towerA.id,
      values: { itemType: 'Block', name: 'Block A', code: 'T-A' },
    }),
  );
  expect(names(store)[0]).toBe('Block A');
  const specifications = [{ name: 'Area', value: '10,000 sq.ft.' }];
  await store.dispatch(
    saveSpecifications({ projectId: PROJECT, itemId: towerA.id, specifications }),
  );
  expect(named(store, 'Block A').specifications).toEqual(specifications);
});

test('a move shows the new order at once and keeps the order the API answers', async () => {
  const store = await loadedStore();
  const clubhouse = named(store, 'Clubhouse');
  const [towerA, towerB] = [named(store, 'Tower A'), named(store, 'Tower B')];
  let release;
  server.use(
    http.patch(url(`/items/${clubhouse.id}/position`), async ({ request }) => {
      expect(await request.json()).toEqual({ position: 1 });
      await new Promise((resolve) => {
        release = resolve;
      });
      return ok({ parentId: null, itemIds: [clubhouse.id, towerB.id, towerA.id] });
    }),
  );
  const saving = store.dispatch(moveItem({ projectId: PROJECT, item: clubhouse, position: 1 }));
  expect(names(store)[0]).toBe('Clubhouse');
  await new Promise((resolve) => setTimeout(resolve, 0));
  release();
  await saving;
  // Another user moved Tower B meanwhile: the answer's order is shown.
  expect(
    selectStructure(store.getState())
      .items.filter(({ level }) => level === 1)
      .map(({ name }) => name),
  ).toEqual(['Clubhouse', 'Tower B', 'Tower A']);
});

test('a failed move puts the row back and keeps the reason', async () => {
  const store = await loadedStore();
  const clubhouse = named(store, 'Clubhouse');
  const before = names(store);
  server.use(
    http.patch(url(`/items/${clubhouse.id}/position`), () =>
      errorResponse(ERROR_CODES.VALIDATION_ERROR, { position: [m.positionOutOfRange] }),
    ),
  );
  await store.dispatch(moveItem({ projectId: PROJECT, item: clubhouse, position: 1 }));
  expect(names(store)).toEqual(before);
  expect(selectMoveError(store.getState())).toMatchObject({ code: 'VALIDATION_ERROR' });
});

test('a delete removes the branch; generate and publish replace the structure', async () => {
  const store = await loadedStore(makeStructure({ status: 'draft', publishedAt: null }));
  const towerA = named(store, 'Tower A');
  server.use(
    http.delete(url(`/items/${towerA.id}`), () =>
      ok({ total: 7, byLevel: [{ level: 1, itemType: 'Tower', count: 1 }] }),
    ),
  );
  await store.dispatch(deleteItem({ projectId: PROJECT, itemId: towerA.id }));
  expect(names(store)).toEqual(['Tower B', 'Floor B1', 'Clubhouse']);
  expect(selectStructure(store.getState())).toMatchObject({ itemCount: 3, levelCount: 2 });

  const generated = makeStructure({ status: 'draft', publishedAt: null });
  server.use(
    http.post(url('/generate'), () => ok(generated, 201)),
    http.post(url('/publish'), () =>
      ok({ ...generated, status: 'published', publishedAt: '2026-12-07T12:00:00.000Z' }),
    ),
  );
  await store.dispatch(
    generateItems({ projectId: PROJECT, values: { parentId: null, levels: [] } }),
  );
  expect(selectStructure(store.getState()).itemCount).toBe(10);
  await store.dispatch(publishStructure(PROJECT));
  expect(selectStructure(store.getState()).status).toBe('published');
});

test('answers for another project than the one shown are ignored', async () => {
  const store = await loadedStore();
  server.use(
    http.get(apiUrl('/projects/8/structure'), () => ok(makeStructure({ projectId: 8, items: [] }))),
  );
  await store.dispatch(loadStructure(8));
  server.use(
    http.post(apiUrl(`/projects/${PROJECT}/structure/publish`), () => ok(makeStructure())),
  );
  await store.dispatch(publishStructure(PROJECT));
  expect(selectStructure(store.getState())).toMatchObject({ projectId: 8, items: [] });
});
