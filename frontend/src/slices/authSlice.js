import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import * as authService from '../services/authService.js';
import { toApiError } from '../utils/toApiError.js';

export const login = createAsyncThunk('auth/login', async (values, { rejectWithValue }) => {
  try {
    return await authService.login(values);
  } catch (error) {
    return rejectWithValue(toApiError(error));
  }
});

export const logout = createAsyncThunk('auth/logout', async (_arg, { rejectWithValue }) => {
  try {
    return await authService.logout();
  } catch (error) {
    return rejectWithValue(toApiError(error));
  }
});

// The session object of the API. In memory only: never copy the access token to localStorage or
// sessionStorage.
const initialState = {
  user: null,
  accessToken: null,
  nextStep: null,
  organization: null,
  permissions: [],
};

const setSession = (_state, { payload }) => ({ ...initialState, ...payload });

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    sessionSet: setSession,
    sessionCleared: () => initialState,
  },
  extraReducers: (builder) => {
    builder.addCase(login.fulfilled, setSession).addCase(logout.fulfilled, () => initialState);
  },
});

export const { sessionSet, sessionCleared } = authSlice.actions;
export const authReducer = authSlice.reducer;

export const selectUser = (state) => state.auth.user;
export const selectAccessToken = (state) => state.auth.accessToken;
export const selectNextStep = (state) => state.auth.nextStep;
