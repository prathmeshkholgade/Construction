import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { REQUEST_STATUS } from '../constants/requestStatus.js';
import { getHealth } from '../services/healthService.js';
import { toApiError } from '../utils/toApiError.js';

// The pattern for every server call: page -> thunk -> service -> axiosClient.
export const fetchHealth = createAsyncThunk('health/fetch', async (_arg, { rejectWithValue }) => {
  try {
    return await getHealth();
  } catch (error) {
    return rejectWithValue(toApiError(error));
  }
});

const healthSlice = createSlice({
  name: 'health',
  initialState: { status: REQUEST_STATUS.idle, error: null },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchHealth.pending, (state) => {
        state.status = REQUEST_STATUS.loading;
        state.error = null;
      })
      .addCase(fetchHealth.fulfilled, (state) => {
        state.status = REQUEST_STATUS.succeeded;
      })
      .addCase(fetchHealth.rejected, (state, { payload }) => {
        state.status = REQUEST_STATUS.failed;
        state.error = payload;
      });
  },
});

export const healthReducer = healthSlice.reducer;
export const selectHealth = (state) => state.health;
