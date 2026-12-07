import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { REQUEST_STATUS } from '../constants/requestStatus.js';
import * as projectService from '../services/projectService.js';
import { toApiError } from '../utils/toApiError.js';

const callService = (name, call) =>
  createAsyncThunk(name, async (values, { rejectWithValue }) => {
    try {
      return await call(values);
    } catch (error) {
      // details: extra facts of the error body, such as existingPartnerId of a name already used.
      const details = error?.response?.data?.error?.details ?? null;
      return rejectWithValue({ ...toApiError(error), details });
    }
  });

/** projectId. Resolves to { partners, meta }. */
export const loadPartners = callService('project/loadPartners', projectService.listPartners);
/** projectId. Resolves to { milestones, meta }. */
export const loadMilestones = callService('project/loadMilestones', projectService.listMilestones);
/** { projectId, values }. Resolves to the saved project; the page loads the project again. */
export const updateProject = callService('project/updateProject', projectService.updateProject);
/** { projectId, search }. Resolves to { partners, meta }; the dialog keeps the list. */
export const loadAvailablePartners = callService(
  'project/loadAvailablePartners',
  projectService.listAvailablePartners,
);
/** { projectId, values }. Resolves to the Partner detail. */
export const addPartnerToProject = callService(
  'project/addPartnerToProject',
  projectService.addPartnerToProject,
);
/** { projectId, values }. A name already used is rejected with details.existingPartnerId. */
export const createPartner = callService('project/createPartner', projectService.createPartner);
/** { projectId, partnerId }. Resolves to the Partner detail; the page keeps it. */
export const loadPartner = callService('project/loadPartner', projectService.getPartner);
/** { projectId, partnerId, values }. Resolves to the Partner detail; 422 name taken keeps details. */
export const updatePartner = callService('project/updatePartner', projectService.updatePartner);
/** { projectId, partnerId, status }. Resolves to the Partner row. */
export const setPartnerStatus = callService(
  'project/setPartnerStatus',
  projectService.setPartnerStatus,
);
/** { projectId, partnerId }. Resolves to the list of Contact. */
export const loadAvailableContacts = callService(
  'project/loadAvailableContacts',
  projectService.listAvailableContacts,
);
/** { projectId, partnerId, values }. Resolves to the Member. */
export const addMember = callService('project/addMember', projectService.addMember);
/** { projectId, partnerId, memberId, values }. Resolves to the Member. */
export const updateMember = callService('project/updateMember', projectService.updateMember);
/** { projectId, partnerId, memberId, status }. Resolves to the Member. */
export const setMemberStatus = callService(
  'project/setMemberStatus',
  projectService.setMemberStatus,
);
/** { projectId, values }. Resolves to the Milestone. */
export const createMilestone = callService(
  'project/createMilestone',
  projectService.createMilestone,
);
/** { projectId, milestoneId, values }. Resolves to the Milestone. */
export const updateMilestone = callService(
  'project/updateMilestone',
  projectService.updateMilestone,
);
/** { projectId, milestoneId }. */
export const deleteMilestone = callService(
  'project/deleteMilestone',
  projectService.deleteMilestone,
);

const emptyList = () => ({
  projectId: null,
  items: [],
  meta: null,
  status: REQUEST_STATUS.idle,
  error: null,
});

/** Adds the three cases of one list: loading (the old rows go), loaded, failed. */
function listCases(builder, thunk, key, itemsOf) {
  builder
    .addCase(thunk.pending, (state, action) => {
      state[key] = { ...emptyList(), projectId: action.meta.arg, status: REQUEST_STATUS.loading };
    })
    .addCase(thunk.fulfilled, (state, action) => {
      // An answer for a project left meanwhile is dropped.
      if (state[key].projectId !== action.meta.arg) return;
      state[key].items = itemsOf(action.payload);
      state[key].meta = action.payload.meta;
      state[key].status = REQUEST_STATUS.succeeded;
    })
    .addCase(thunk.rejected, (state, action) => {
      if (state[key].projectId !== action.meta.arg) return;
      state[key].status = REQUEST_STATUS.failed;
      state[key].error = action.payload ?? { message: action.error.message };
    });
}

const projectSlice = createSlice({
  name: 'project',
  initialState: { partners: emptyList(), milestones: emptyList() },
  reducers: {},
  extraReducers: (builder) => {
    listCases(builder, loadPartners, 'partners', (payload) => payload.partners);
    listCases(builder, loadMilestones, 'milestones', (payload) => payload.milestones);
  },
});

export const projectReducer = projectSlice.reducer;

export const selectPartners = (state) => state.project.partners;
export const selectMilestones = (state) => state.project.milestones;
