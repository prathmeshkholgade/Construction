import { ERROR_CODES } from '@construction/shared';
import { API_ENDPOINTS } from '../constants/apiEndpoints.js';
import {
  organizationSuspended,
  selectAccessToken,
  selectNextStep,
  selectUser,
  sessionEnded,
  sessionSet,
} from '../slices/authSlice.js';
import { refreshSession } from './authService.js';
import { axiosClient } from './axiosClient.js';

// A 403 with one of these means that the nextStep in the store is out of date.
const STEP_CODES = [ERROR_CODES.EMAIL_NOT_VERIFIED.code, ERROR_CODES.ORGANIZATION_REQUIRED.code];

/**
 * Adds the Bearer token to requests. On a 401 it refreshes the session once and repeats the
 * request. On a 403 EMAIL_NOT_VERIFIED or ORGANIZATION_REQUIRED it refreshes the session once,
 * so the routes lead to its nextStep, and repeats the request only when no step is left (another
 * organization was opened). A 403 ORGANIZATION_SUSPENDED also marks the session, so the app shows
 * one screen for it (DEC-013). Other 403 codes go to the page, which shows the message.
 * Returns a function that removes the interceptors.
 */
export function setupInterceptors(store) {
  const readToken = () => selectAccessToken(store.getState());

  /** True when there is a new access token for the same user. */
  async function renewToken(usedToken) {
    if (!readToken()) return false; // logged out in the meantime
    if (readToken() !== usedToken) return true; // another request already renewed it
    const { id } = selectUser(store.getState());
    let session;
    try {
      session = await refreshSession();
    } catch (error) {
      // Without an answer, or with a server error, the session may still be fine.
      if (error.response?.status !== 401) throw error;
      if (readToken() === usedToken) store.dispatch(sessionEnded());
      return false;
    }
    if (readToken() === usedToken) store.dispatch(sessionSet(session));
    // Someone else may have logged in, in another tab. Do not repeat this request as them.
    return selectUser(store.getState())?.id === id;
  }

  const requestId = axiosClient.interceptors.request.use((config) => {
    const token = readToken();
    if (token) config.headers.set('Authorization', `Bearer ${token}`);
    return Object.assign(config, { usedToken: token });
  });

  /** True when the session was renewed and no onboarding step is left. */
  async function renewForStep(usedToken) {
    try {
      return (await renewToken(usedToken)) && !selectNextStep(store.getState());
    } catch {
      return false; // the refresh failed: report the 403 itself
    }
  }

  const responseId = axiosClient.interceptors.response.use(undefined, async (error) => {
    const { config, response } = error;
    if (
      response?.status === 403 &&
      response.data?.error?.code === ERROR_CODES.ORGANIZATION_SUSPENDED.code &&
      config?.usedToken &&
      config.usedToken === readToken()
    ) {
      store.dispatch(organizationSuspended());
    }
    const canRetry =
      config && !config.hasRetried && !config.url.startsWith(API_ENDPOINTS.auth.prefix);
    const isStep = response?.status === 403 && STEP_CODES.includes(response.data?.error?.code);
    if (!canRetry || (response?.status !== 401 && !isStep)) throw error;
    const renewed = isStep
      ? await renewForStep(config.usedToken)
      : await renewToken(config.usedToken);
    if (!renewed) throw error;
    return axiosClient({ ...config, hasRetried: true });
  });

  return () => {
    axiosClient.interceptors.request.eject(requestId);
    axiosClient.interceptors.response.eject(responseId);
  };
}
