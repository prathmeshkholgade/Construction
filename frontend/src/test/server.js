import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';

export const apiUrl = (path) => `http://localhost/api${path}`;

export const server = setupServer(
  http.get(apiUrl('/health'), () =>
    HttpResponse.json({ success: true, data: { status: 'ok', database: 'up' } }),
  ),
);

/** A response in the API's standard error shape; pass an entry of ERROR_CODES. */
export const errorResponse = ({ code, status, message }, fields) =>
  HttpResponse.json(
    { success: false, error: { code, message, ...(fields && { fields }) } },
    { status },
  );
