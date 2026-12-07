import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import {
  insertItem,
  movedIds,
  orderSiblings,
  removeBranch,
  replaceItem,
  structureCounts,
} from '../components/project-structure/structureTree.js';
import { REQUEST_STATUS } from '../constants/requestStatus.js';
import * as service from '../services/projectStructureService.js';
import { toApiError } from '../utils/toApiError.js';

// The structure of the open project. Pages call the thunks; every change is saved at once and
// the loaded tree is updated from the answer, so the page does not load it again.
const call = (name, run) =>
  createAsyncThunk(`projectStructure/${name}`, async (arg, { rejectWithValue }) => {
    try {
      return await run(arg);
    } catch (error) {
      return rejectWithValue(toApiError(error));
    }
  });

export const loadStructure = call('load', (projectId) => service.getStructure(projectId));
/** { projectId, values }: values of createStructureItemSchema. */
export const addItem = call('addItem', ({ projectId, values }) =>
  service.createItem(projectId, values),
);
/** { projectId, itemId, values }. */
export const editItem = call('editItem', ({ projectId, itemId, values }) =>
  service.updateItem(projectId, itemId, values),
);
/** { projectId, itemId, specifications }. */
export const saveSpecifications = call(
  'saveSpecifications',
  ({ projectId, itemId, specifications }) =>
    service.saveSpecifications(projectId, itemId, specifications),
);
/** { projectId, item, position }. The row moves at once and goes back if saving fails. */
export const moveItem = call('moveItem', ({ projectId, item, position }) =>
  service.moveItem(projectId, item.id, position),
);
/** { projectId, itemId }. */
export const deleteItem = call('deleteItem', ({ projectId, itemId }) =>
  service.deleteItem(projectId, itemId),
);
/** { projectId, values }: values of generateStructureSchema. */
export const generateItems = call('generate', ({ projectId, values }) =>
  service.generate(projectId, values),
);
export const publishStructure = call('publish', (projectId) => service.publish(projectId));

const initialState = {
  projectId: null,
  structure: null,
  status: REQUEST_STATUS.idle,
  error: null,
  /** The sibling order before a move that is still saving, to go back to if it fails. */
  movesSaving: {},
  moveError: null,
};

/** Applies a change to the items and keeps itemCount and levelCount right. */
function changeItems(state, change) {
  const items = change(state.structure.items);
  Object.assign(state.structure, { items, ...structureCounts(items) });
}

// A change answered for another project than the one shown (the user moved on) is ignored.
const isShown = (state, projectId) => state.structure && state.projectId === projectId;

const projectStructureSlice = createSlice({
  name: 'projectStructure',
  initialState,
  reducers: {
    moveErrorCleared(state) {
      state.moveError = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(loadStructure.pending, (state, { meta }) => {
        if (state.projectId !== meta.arg) {
          state.structure = null;
          state.projectId = meta.arg;
        }
        state.status = REQUEST_STATUS.loading;
        state.error = null;
      })
      .addCase(loadStructure.fulfilled, (state, { payload, meta }) => {
        if (state.projectId !== meta.arg) return;
        state.status = REQUEST_STATUS.succeeded;
        state.structure = payload;
      })
      .addCase(loadStructure.rejected, (state, { payload, meta }) => {
        if (state.projectId !== meta.arg) return;
        state.status = REQUEST_STATUS.failed;
        state.error = payload;
      })
      .addCase(addItem.fulfilled, (state, { payload, meta }) => {
        if (isShown(state, meta.arg.projectId))
          changeItems(state, (items) => insertItem(items, payload));
      })
      .addCase(editItem.fulfilled, (state, { payload, meta }) => {
        if (isShown(state, meta.arg.projectId))
          changeItems(state, (items) => replaceItem(items, payload));
      })
      .addCase(saveSpecifications.fulfilled, (state, { payload, meta }) => {
        if (isShown(state, meta.arg.projectId))
          changeItems(state, (items) => replaceItem(items, payload));
      })
      .addCase(moveItem.pending, (state, { meta }) => {
        const { projectId, item, position } = meta.arg;
        if (!isShown(state, projectId)) return;
        const before = state.structure.items
          .filter(({ parentId }) => parentId === item.parentId)
          .map(({ id }) => id);
        state.movesSaving[meta.requestId] = { parentId: item.parentId, itemIds: before };
        state.moveError = null;
        changeItems(state, (items) =>
          orderSiblings(items, item.parentId, movedIds(items, item, position)),
        );
      })
      .addCase(moveItem.fulfilled, (state, { payload, meta }) => {
        delete state.movesSaving[meta.requestId];
        if (!isShown(state, meta.arg.projectId)) return;
        changeItems(state, (items) => orderSiblings(items, payload.parentId, payload.itemIds));
      })
      .addCase(moveItem.rejected, (state, { payload, meta }) => {
        const before = state.movesSaving[meta.requestId];
        delete state.movesSaving[meta.requestId];
        if (!before || !isShown(state, meta.arg.projectId)) return;
        changeItems(state, (items) => orderSiblings(items, before.parentId, before.itemIds));
        state.moveError = payload;
      })
      .addCase(deleteItem.fulfilled, (state, { meta }) => {
        if (isShown(state, meta.arg.projectId)) {
          changeItems(state, (items) => removeBranch(items, meta.arg.itemId));
        }
      })
      .addCase(generateItems.fulfilled, (state, { payload, meta }) => {
        if (isShown(state, meta.arg.projectId)) state.structure = payload;
      })
      .addCase(publishStructure.fulfilled, (state, { payload, meta }) => {
        if (isShown(state, meta.arg)) state.structure = payload;
      });
  },
});

export const { moveErrorCleared } = projectStructureSlice.actions;
export const projectStructureReducer = projectStructureSlice.reducer;

export const selectStructureState = (state) => state.projectStructure;
export const selectStructure = (state) => state.projectStructure.structure;
export const selectMoveError = (state) => state.projectStructure.moveError;
