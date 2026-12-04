import { API_ENDPOINTS } from '../constants/apiEndpoints.js';
import { axiosClient } from './axiosClient.js';

/** Like login. The session can only verify the email. */
export async function signUp(values) {
  const { data } = await axiosClient.post(API_ENDPOINTS.auth.signUp, values);
  return data.data;
}

/** Sets the httpOnly refresh cookie. Resolves to the session object. */
export async function login(values) {
  const { data } = await axiosClient.post(API_ENDPOINTS.auth.login, values);
  return data.data;
}

/** Ends the session of the refresh cookie on the server. */
export async function logout() {
  await axiosClient.post(API_ENDPOINTS.auth.logout);
}

let refreshing = null;

/**
 * Uses the httpOnly refresh cookie. Resolves to the session object. Calls at the same time share
 * one request, because each one replaces the cookie.
 */
export function refreshSession() {
  refreshing ??= axiosClient
    .post(API_ENDPOINTS.auth.refresh)
    .then(({ data }) => data.data)
    .finally(() => {
      refreshing = null;
    });
  return refreshing;
}
