import axios from 'axios';
import { env } from '../config/env.js';

/** The single Axios instance. Only files in services/ import it. */
export const axiosClient = axios.create({
  baseURL: env.apiBaseUrl,
  withCredentials: true, // sends the httpOnly refresh cookie
  timeout: 15_000,
});
