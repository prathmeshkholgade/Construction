import { API_ENDPOINTS } from '../constants/apiEndpoints.js';
import { credentialsSet, selectAccessToken, sessionCleared } from '../slices/authSlice.js';
import { refreshSession } from './authService.js';
import { axiosClient } from './axiosClient.js';

/**
 * Adds the Bearer token to requests, and on a 401 refreshes the session once and retries.
 * Requests that fail together share one refresh. Returns a function that removes the interceptors.
 */
export function setupInterceptors(store) {
  let refreshing = null;

  const refreshOnce = () => {
    refreshing ??= refreshSession()
      .then((session) => {
        store.dispatch(credentialsSet(session));
        return session.accessToken;
      })
      .catch((error) => {
        store.dispatch(sessionCleared());
        throw error;
      })
      .finally(() => {
        refreshing = null;
      });
    return refreshing;
  };

  const requestId = axiosClient.interceptors.request.use((config) => {
    const token = selectAccessToken(store.getState());
    if (token) config.headers.set('Authorization', `Bearer ${token}`);
    return config;
  });

  const responseId = axiosClient.interceptors.response.use(undefined, async (error) => {
    const { config, response } = error;
    const canRefresh =
      response?.status === 401 &&
      config &&
      !config.hasRetried &&
      !config.url.startsWith(API_ENDPOINTS.auth.prefix);
    if (!canRefresh) throw error;

    try {
      await refreshOnce();
    } catch {
      throw error; // report the original 401
    }
    return axiosClient({ ...config, hasRetried: true });
  });

  return () => {
    axiosClient.interceptors.request.eject(requestId);
    axiosClient.interceptors.response.eject(responseId);
  };
}
