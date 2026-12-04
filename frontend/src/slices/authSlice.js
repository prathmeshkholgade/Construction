import { createSlice } from '@reduxjs/toolkit';

// In memory only: never copy the access token to localStorage or sessionStorage.
const initialState = { user: null, accessToken: null };

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    credentialsSet: (_state, { payload }) => ({
      user: payload.user,
      accessToken: payload.accessToken,
    }),
    sessionCleared: () => initialState,
  },
});

export const { credentialsSet, sessionCleared } = authSlice.actions;
export const authReducer = authSlice.reducer;

export const selectUser = (state) => state.auth.user;
export const selectAccessToken = (state) => state.auth.accessToken;
