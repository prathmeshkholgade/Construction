import { API_ENDPOINTS } from '../constants/apiEndpoints.js';
import { axiosClient } from './axiosClient.js';

// The auth module adds login, signup and logout here, and builds this endpoint.
/** Uses the httpOnly refresh cookie. Resolves to { user, accessToken }. */
export async function refreshSession() {
  const { data } = await axiosClient.post(API_ENDPOINTS.auth.refresh);
  return data.data;
}
