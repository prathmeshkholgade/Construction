import { ERROR_CODES } from '@construction/shared';
import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { REQUEST_STATUS } from '../constants/requestStatus.js';
import * as authService from '../services/authService.js';
import { toApiError } from '../utils/toApiError.js';

export const signUp = createAsyncThunk('auth/signUp', async (values, { rejectWithValue }) => {
  try {
    return await authService.signUp(values);
  } catch (error) {
    return rejectWithValue(toApiError(error));
  }
});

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

/** At app start: continues the session of the refresh cookie. Without one it resolves to null. */
export const restoreSession = createAsyncThunk(
  'auth/restore',
  async (_arg, { dispatch, rejectWithValue }) => {
    try {
      return await authService.refreshSession();
    } catch (error) {
      const apiError = toApiError(error);
      if (apiError.status !== 401) return rejectWithValue(apiError);
      if (apiError.code === ERROR_CODES.SESSION_ENDED.code) dispatch(sessionEnded());
      return null;
    }
  },
);

/** For a verified user, for example after verifying in another tab: gets the session with the next step. */
const rejectOnVerifyPage = (error, { dispatch, rejectWithValue }) => {
  const apiError = toApiError(error);
  if (apiError.code === ERROR_CODES.EMAIL_ALREADY_VERIFIED.code) dispatch(restoreSession());
  return rejectWithValue(apiError);
};

export const verifyEmail = createAsyncThunk('auth/verifyEmail', async (values, thunkApi) => {
  try {
    return await authService.verifyEmail(values);
  } catch (error) {
    return rejectOnVerifyPage(error, thunkApi);
  }
});

export const resendCode = createAsyncThunk('auth/resendCode', async (_arg, thunkApi) => {
  try {
    return await authService.resendCode();
  } catch (error) {
    return rejectOnVerifyPage(error, thunkApi);
  }
});

export const changeEmail = createAsyncThunk('auth/changeEmail', async (values, thunkApi) => {
  try {
    return await authService.changeEmail(values);
  } catch (error) {
    return rejectOnVerifyPage(error, thunkApi);
  }
});

const callService = (name, call) =>
  createAsyncThunk(name, async (values, { rejectWithValue }) => {
    try {
      return await call(values);
    } catch (error) {
      return rejectWithValue(toApiError(error));
    }
  });

export const forgotPassword = callService('auth/forgotPassword', authService.forgotPassword);
export const checkResetLink = callService('auth/checkResetLink', authService.checkResetLink);
/** Every session of the user ends on the server, so this browser forgets its session too. */
export const resetPassword = callService('auth/resetPassword', authService.resetPassword);
/** { values, photo, onProgress }. Resolves to the session, with the next step. */
export const saveProfile = callService('auth/saveProfile', authService.saveProfile);
/** { values, logo, onProgress }. Resolves to { organization, session }. */
export const createOrganization = callService(
  'auth/createOrganization',
  authService.createOrganization,
);
/** Resolves to an object URL of the image: see useImageUrl. */
export const loadCurrentOrganization = callService(
  'auth/loadCurrentOrganization',
  authService.getCurrentOrganization,
);
export const createProject = callService('auth/createProject', authService.createProject);
export const listProjects = callService('auth/listProjects', authService.listProjects);
export const loadProject = callService('auth/loadProject', authService.getProject);
export const loadImage = callService('auth/loadImage', authService.loadImage);

// The session object of the API. In memory only: never copy the access token to localStorage or
// sessionStorage.
const NO_SESSION = {
  user: null,
  accessToken: null,
  nextStep: null,
  organization: null,
  permissions: [],
  /** While the email is not verified: the time from which another code can be requested. */
  resendAt: null,
};
const initialState = {
  ...NO_SESSION,
  /** Why there is no user any more: 'loggedOut', 'ended' or null. */
  exit: null,
  /** The API answered 403 ORGANIZATION_SUSPENDED for the active organization (DEC-013). */
  organizationSuspended: false,
  startup: { status: REQUEST_STATUS.idle, error: null },
};

/** A new session of the same user for the same organization stays suspended: a refresh keeps it. */
const setSession = (state, { payload }) => {
  const isSame =
    state.user?.id === payload.user?.id &&
    (state.organization?.id ?? null) === (payload.organization?.id ?? null);
  const organizationSuspended = state.organizationSuspended && isSame;
  Object.assign(state, NO_SESSION, payload, { exit: null, organizationSuspended });
};
const removeSession = (exit) => (state) => {
  Object.assign(state, NO_SESSION, { exit, organizationSuspended: false });
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    sessionSet: setSession,
    /** The server no longer accepts the session. */
    sessionEnded: removeSession('ended'),
    organizationSuspended: (state) => {
      if (state.user) state.organizationSuspended = true;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(signUp.fulfilled, setSession)
      .addCase(login.fulfilled, setSession)
      .addCase(verifyEmail.fulfilled, setSession)
      .addCase(resendCode.fulfilled, (state, { payload }) => {
        state.resendAt = payload;
      })
      .addCase(changeEmail.fulfilled, setSession)
      .addCase(saveProfile.fulfilled, setSession)
      .addCase(createOrganization.fulfilled, (state, { payload }) =>
        setSession(state, { payload: payload.session }),
      )
      .addCase(resetPassword.fulfilled, removeSession('loggedOut'))
      .addCase(logout.fulfilled, removeSession('loggedOut'))
      .addCase(restoreSession.pending, (state) => {
        state.startup = { status: REQUEST_STATUS.loading, error: null };
      })
      .addCase(restoreSession.fulfilled, (state, action) => {
        state.startup.status = REQUEST_STATUS.succeeded;
        if (action.payload) setSession(state, action);
      })
      .addCase(restoreSession.rejected, (state, { payload }) => {
        state.startup = { status: REQUEST_STATUS.failed, error: payload };
      });
  },
});

export const { sessionSet, sessionEnded, organizationSuspended } = authSlice.actions;
export const authReducer = authSlice.reducer;

export const selectUser = (state) => state.auth.user;
export const selectAccessToken = (state) => state.auth.accessToken;
export const selectNextStep = (state) => state.auth.nextStep;
export const selectPermissions = (state) => state.auth.permissions;
/** Only to show or hide parts of a page: the API checks every request again. */
export const selectHasPermission = (permission) => (state) =>
  state.auth.permissions.includes(permission);
export const selectResendAt = (state) => state.auth.resendAt;
export const selectExit = (state) => state.auth.exit;
export const selectOrganizationSuspended = (state) => state.auth.organizationSuspended;
export const selectStartup = (state) => state.auth.startup;
