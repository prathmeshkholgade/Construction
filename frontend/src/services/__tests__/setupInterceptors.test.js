import { ERROR_CODES } from '@construction/shared';
import { http, HttpResponse } from 'msw';
import { makeStore } from '../../app/store.js';
import { credentialsSet } from '../../slices/authSlice.js';
import { apiUrl, errorResponse, server } from '../../test/server.js';
import { axiosClient } from '../axiosClient.js';
import { setupInterceptors } from '../setupInterceptors.js';

const user = { id: 1, roles: [] };
let store;
let removeInterceptors;
let refreshCalls;

beforeEach(() => {
  store = makeStore();
  removeInterceptors = setupInterceptors(store);
  store.dispatch(credentialsSet({ user, accessToken: 'old' }));
  refreshCalls = 0;
  server.use(
    http.get(apiUrl('/items'), ({ request }) =>
      request.headers.get('authorization') === 'Bearer new'
        ? HttpResponse.json({ success: true, data: 'items' })
        : errorResponse(ERROR_CODES.UNAUTHORIZED),
    ),
    http.post(apiUrl('/auth/refresh'), () => {
      refreshCalls += 1;
      return HttpResponse.json({ success: true, data: { user, accessToken: 'new' } });
    }),
  );
});

afterEach(() => removeInterceptors());

test('requests that fail together share one refresh and are retried', async () => {
  const responses = await Promise.all([axiosClient.get('/items'), axiosClient.get('/items')]);
  expect(responses.map((r) => r.data.data)).toEqual(['items', 'items']);
  expect(refreshCalls).toBe(1);
  expect(store.getState().auth.accessToken).toBe('new');
});

test('a failed refresh clears the session and reports the original 401', async () => {
  server.use(
    http.post(apiUrl('/auth/refresh'), () => {
      refreshCalls += 1;
      return errorResponse(ERROR_CODES.UNAUTHORIZED);
    }),
  );
  await expect(axiosClient.get('/items')).rejects.toMatchObject({
    response: { status: 401 },
    config: { url: '/items' },
  });
  expect(refreshCalls).toBe(1);
  expect(store.getState().auth).toEqual({ user: null, accessToken: null });
});

test('a request that still gets 401 after the refresh is not retried forever', async () => {
  server.use(http.get(apiUrl('/items'), () => errorResponse(ERROR_CODES.UNAUTHORIZED)));
  await expect(axiosClient.get('/items')).rejects.toMatchObject({ response: { status: 401 } });
  expect(refreshCalls).toBe(1);
});
