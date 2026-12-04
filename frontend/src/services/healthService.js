import { API_ENDPOINTS } from '../constants/apiEndpoints.js';
import { axiosClient } from './axiosClient.js';

export async function getHealth() {
  const { data } = await axiosClient.get(API_ENDPOINTS.health);
  return data.data;
}
