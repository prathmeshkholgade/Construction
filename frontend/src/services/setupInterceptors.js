import { API_ENDPOINTS } from '../constants/apiEndpoints.js';
import { selectAccessToken, selectUser, sessionEnded, sessionSet } from '../slices/authSlice.js';
import { refreshSession } from './authService.js';
import { axiosClient } from './axiosClient.js';

/**
 * Adds the Bearer token to requests. On a 401 it refreshes the session once and repeats the
 * request. Returns a function that removes the interceptors.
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

  const responseId = axiosClient.interceptors.response.use(undefined, async (error) => {
    const { config, response } = error;
    const canRenew =
      response?.status === 401 &&
      config &&
      !config.hasRetried &&
      !config.url.startsWith(API_ENDPOINTS.auth.prefix);
    if (!canRenew || !(await renewToken(config.usedToken))) throw error;
    return axiosClient({ ...config, hasRetried: true });
  });

  return () => {
    axiosClient.interceptors.request.eject(requestId);
    axiosClient.interceptors.response.eject(responseId);
  };
}
