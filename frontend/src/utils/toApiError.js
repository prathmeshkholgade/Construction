import { commonMessages, ERROR_CODES } from '@construction/shared';

/** Turns any Axios failure into a plain { status, code, message, fields } for slices and forms. */
export function toApiError(error) {
  const status = error?.response?.status ?? null;
  const apiError = error?.response?.data?.error;
  if (apiError?.code) {
    const { code, message, fields = null } = apiError;
    return { status, code, message, fields };
  }
  if (error?.isAxiosError && !error.response) {
    return { status, code: 'NETWORK_ERROR', message: commonMessages.networkError, fields: null };
  }
  const { code, message } = ERROR_CODES.INTERNAL_ERROR;
  return { status, code, message, fields: null };
}
