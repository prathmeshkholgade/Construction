import { API_ENDPOINTS } from '../constants/apiEndpoints.js';
import { axiosClient } from './axiosClient.js';

const resendTime = (seconds) => Date.now() + seconds * 1000;

/** The session object. Its resendInSeconds becomes resendAt, a time, so that it does not get old. */
function readSession({ data }) {
  const { resendInSeconds, ...session } = data.data;
  return resendInSeconds === undefined
    ? session
    : { ...session, resendAt: resendTime(resendInSeconds) };
}

/** Like login. The session can only verify the email. */
export async function signUp(values) {
  return readSession(await axiosClient.post(API_ENDPOINTS.auth.signUp, values));
}

/** Sets the httpOnly refresh cookie. Resolves to the session object. */
export async function login(values) {
  return readSession(await axiosClient.post(API_ENDPOINTS.auth.login, values));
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
    .then(readSession)
    .finally(() => {
      refreshing = null;
    });
  return refreshing;
}

export async function verifyEmail(values) {
  return readSession(await axiosClient.post(API_ENDPOINTS.account.verifyEmail, values));
}

/** Resolves to the time from which another code can be requested. */
export async function resendCode() {
  const { data } = await axiosClient.post(API_ENDPOINTS.account.resendCode);
  return resendTime(data.data.resendInSeconds);
}

/** Like signUp: the session with the new address, and a code is sent to it. */
export async function changeEmail(values) {
  return readSession(await axiosClient.patch(API_ENDPOINTS.account.changeEmail, values));
}

/** The answer is the same whether or not the account exists. */
export async function forgotPassword(values) {
  await axiosClient.post(API_ENDPOINTS.auth.forgotPassword, values);
}

export async function checkResetLink(values) {
  await axiosClient.post(API_ENDPOINTS.auth.checkResetLink, values);
}

/** Every session of the user ends. */
export async function resetPassword(values) {
  await axiosClient.post(API_ENDPOINTS.auth.resetPassword, values);
}

/**
 * A form with an image as multipart: empty optional fields go as '' and are stored as null.
 * onProgress gets the percentage of the upload.
 */
function sendWithImage(method, url, { values, imageName, image, onProgress }) {
  const body = new FormData();
  for (const [name, value] of Object.entries(values)) body.append(name, String(value ?? ''));
  if (image) body.append(imageName, image);
  return axiosClient[method](url, body, {
    onUploadProgress: ({ loaded, total }) => {
      if (onProgress && total) onProgress(Math.round((loaded / total) * 100));
    },
  });
}

/** The profile form, with the new photo if there is one. */
export async function saveProfile({ values, photo, onProgress }) {
  return readSession(
    await sendWithImage('put', API_ENDPOINTS.account.profile, {
      values,
      imageName: 'photo',
      image: photo,
      onProgress,
    }),
  );
}

/** Resolves to { organization, session }: the session works for the new organization. */
export async function createOrganization({ values, logo, onProgress }) {
  const response = await sendWithImage('post', API_ENDPOINTS.organizations.create, {
    values,
    imageName: 'logo',
    image: logo,
    onProgress,
  });
  const { organization, session } = response.data.data;
  return { organization, session: readSession({ data: { data: session } }) };
}

/**
 * Loads an image that needs the access token, such as photoPath. Resolves to an object URL: the
 * caller frees it with URL.revokeObjectURL.
 */
export async function loadImage(imagePath) {
  const { data } = await axiosClient.get(imagePath, { responseType: 'blob' });
  return URL.createObjectURL(data);
}

/** The active organization: the Organization object of the API contract. */
export async function getCurrentOrganization() {
  const { data } = await axiosClient.get(API_ENDPOINTS.organizations.current);
  return data.data;
}

/**
 * One page of the organization's projects, newest first, and meta { page, pageSize, total,
 * activeCount }. query holds page and pageSize as they are; the API checks them.
 */
export async function listProjects(query = {}) {
  const { data } = await axiosClient.get(API_ENDPOINTS.projects.list, { params: query });
  return { projects: data.data, meta: data.meta };
}

/** One project of the organization. The ID is sent as written in the address, so the API checks it. */
export async function getProject(id) {
  const { data } = await axiosClient.get(API_ENDPOINTS.projects.one(id));
  return data.data;
}

/** Resolves to the new Project. */
export async function createProject(values) {
  const { data } = await axiosClient.post(API_ENDPOINTS.projects.create, values);
  return data.data;
}
