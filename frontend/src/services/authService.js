import { API_ENDPOINTS } from '../constants/apiEndpoints.js';
import { axiosClient } from './axiosClient.js';

/** Sets the httpOnly refresh cookie. Resolves to the session object. */
export async function login(values) {
  const { data } = await axiosClient.post(API_ENDPOINTS.auth.login, values);
  return data.data;
}

/** Ends the session of the refresh cookie on the server. */
export async function logout() {
  await axiosClient.post(API_ENDPOINTS.auth.logout);
}

// The API of this one comes with AUTH-003.
/** Uses the httpOnly refresh cookie. Resolves to the session object. */
export async function refreshSession() {
  const { data } = await axiosClient.post(API_ENDPOINTS.auth.refresh);
  return data.data;
}
