import { ERROR_CODES, ONBOARDING_STEPS } from '@construction/shared';
import { delay, http, HttpResponse } from 'msw';
import { makeStore } from '../../app/store.js';
import { sessionEnded, sessionSet } from '../../slices/authSlice.js';
import { apiUrl, errorResponse, server } from '../../test/server.js';
import { makeSession } from '../../test/session.js';
import { axiosClient } from '../axiosClient.js';
import { setupInterceptors } from '../setupInterceptors.js';

const renewed = makeSession({ accessToken: 'new' });
let store;
let removeInterceptors;
let refreshCalls;
let itemCalls;

const answerRefresh = (answer) =>
  server.use(
    http.post(apiUrl('/auth/refresh'), () => {
      refreshCalls += 1;
      return answer();
    }),
  );
const auth = () => store.getState().auth;

beforeEach(() => {
  store = makeStore();
  removeInterceptors = setupInterceptors(store);
  store.dispatch(sessionSet(makeSession({ accessToken: 'old' })));
  refreshCalls = 0;
  itemCalls = 0;
  server.use(
    http.get(apiUrl('/items'), () => {
      itemCalls += 1;
      return undefined; // the next handler answers
    }),
    http.get(apiUrl('/items'), ({ request }) =>
      request.headers.get('authorization') === 'Bearer new'
        ? HttpResponse.json({ success: true, data: 'items' })
        : errorResponse(ERROR_CODES.UNAUTHORIZED),
    ),
  );
  answerRefresh(() => HttpResponse.json({ success: true, data: renewed }));
});

afterEach(() => removeInterceptors());

test('requests that fail together share one refresh and are repeated', async () => {
  const responses = await Promise.all([axiosClient.get('/items'), axiosClient.get('/items')]);
  expect(responses.map((r) => r.data.data)).toEqual(['items', 'items']);
  expect(refreshCalls).toBe(1);
  expect(auth().accessToken).toBe('new');
});

test('a 401 that arrives after the refresh uses the new token without another refresh', async () => {
  server.use(
    http.get(apiUrl('/slow'), async ({ request }) => {
      if (request.headers.get('authorization') === 'Bearer new') {
        return HttpResponse.json({ success: true, data: 'slow' });
      }
      await delay(100);
      return errorResponse(ERROR_CODES.UNAUTHORIZED);
    }),
  );
  const slow = axiosClient.get('/slow');
  await axiosClient.get('/items');
  expect((await slow).data.data).toBe('slow');
  expect(refreshCalls).toBe(1);
});

test('when the session has ended, the user is removed and the original 401 is reported', async () => {
  answerRefresh(() => errorResponse(ERROR_CODES.SESSION_ENDED));
  await expect(axiosClient.get('/items')).rejects.toMatchObject({
    response: { status: 401 },
    config: { url: '/items' },
  });
  expect(refreshCalls).toBe(1);
  expect(auth()).toMatchObject({ user: null, accessToken: null, exit: 'ended' });
});

test.each([
  ['no connection', () => HttpResponse.error()],
  ['a server error', () => errorResponse(ERROR_CODES.SERVICE_UNAVAILABLE)],
])('%s during the refresh does not log the user out', async (_name, answer) => {
  answerRefresh(answer);
  await expect(axiosClient.get('/items')).rejects.toMatchObject({
    config: { url: '/auth/refresh' },
  });
  expect(auth().accessToken).toBe('old');
});

test('a user who logs out during the refresh stays logged out', async () => {
  answerRefresh(() => {
    store.dispatch(sessionEnded());
    return HttpResponse.json({ success: true, data: renewed });
  });
  await expect(axiosClient.get('/items')).rejects.toMatchObject({ response: { status: 401 } });
  expect(auth().user).toBeNull();
  expect(itemCalls).toBe(1);
});

test('a request is not repeated as another user who logged in in another tab', async () => {
  const other = makeSession({ accessToken: 'new', user: { id: 2, name: 'Other' } });
  answerRefresh(() => HttpResponse.json({ success: true, data: other }));
  await expect(axiosClient.get('/items')).rejects.toMatchObject({ response: { status: 401 } });
  expect(itemCalls).toBe(1);
  expect(auth().user.id).toBe(2);
});

test('a request that still gets 401 after the refresh is not repeated forever', async () => {
  server.use(http.get(apiUrl('/items'), () => errorResponse(ERROR_CODES.UNAUTHORIZED)));
  await expect(axiosClient.get('/items')).rejects.toMatchObject({ response: { status: 401 } });
  expect(refreshCalls).toBe(1);
});

describe('a 403 that names an onboarding step', () => {
  let guardedCalls;
  // Answers with `code` until a request carries the renewed token, then with `then`.
  const answerGuarded = (
    code,
    then = () => HttpResponse.json({ success: true, data: 'guarded' }),
  ) =>
    server.use(
      http.get(apiUrl('/guarded'), ({ request }) => {
        guardedCalls += 1;
        return request.headers.get('authorization') === 'Bearer new'
          ? then()
          : errorResponse(ERROR_CODES[code]);
      }),
    );
  const refreshTo = (changes) =>
    answerRefresh(() =>
      HttpResponse.json({ success: true, data: makeSession({ accessToken: 'new', ...changes }) }),
    );

  beforeEach(() => {
    guardedCalls = 0;
  });

  test.each([
    ['EMAIL_NOT_VERIFIED', ONBOARDING_STEPS.verifyEmail],
    ['ORGANIZATION_REQUIRED', ONBOARDING_STEPS.organization],
  ])('%s refreshes the session once, so the routes lead to the step', async (code, nextStep) => {
    answerGuarded(code);
    refreshTo({ nextStep, organization: null, permissions: [] });
    await expect(axiosClient.get('/guarded')).rejects.toMatchObject({
      response: { status: 403, data: { error: { code } } },
    });
    expect(refreshCalls).toBe(1);
    expect(guardedCalls).toBe(1); // not repeated: it would fail again
    expect(auth()).toMatchObject({ accessToken: 'new', nextStep });
  });

  test('ORGANIZATION_REQUIRED is repeated once when the refresh opened another organization', async () => {
    answerGuarded('ORGANIZATION_REQUIRED');
    refreshTo({ nextStep: null });
    expect((await axiosClient.get('/guarded')).data.data).toBe('guarded');
    expect(refreshCalls).toBe(1);
    expect(guardedCalls).toBe(2);
  });

  test('a repeated request that is refused again is not repeated forever', async () => {
    answerGuarded('ORGANIZATION_REQUIRED', () => errorResponse(ERROR_CODES.ORGANIZATION_REQUIRED));
    refreshTo({ nextStep: null });
    await expect(axiosClient.get('/guarded')).rejects.toMatchObject({ response: { status: 403 } });
    expect(refreshCalls).toBe(1);
    expect(guardedCalls).toBe(2);
  });

  test('when the refresh cannot be done, the 403 is reported', async () => {
    answerGuarded('EMAIL_NOT_VERIFIED');
    answerRefresh(() => HttpResponse.error());
    await expect(axiosClient.get('/guarded')).rejects.toMatchObject({
      response: { status: 403 },
      config: { url: '/guarded' },
    });
    expect(auth().accessToken).toBe('old');
  });

  test.each(['ORGANIZATION_SUSPENDED', 'FORBIDDEN', 'PROFILE_INCOMPLETE'])(
    '%s goes to the page as it is, without a refresh',
    async (code) => {
      answerGuarded(code);
      await expect(axiosClient.get('/guarded')).rejects.toMatchObject({
        response: { status: 403, data: { error: { code } } },
      });
      expect(refreshCalls).toBe(0);
      expect(guardedCalls).toBe(1);
    },
  );
});

describe('403 ORGANIZATION_SUSPENDED (DEC-013)', () => {
  beforeEach(() => {
    server.use(
      http.get(apiUrl('/suspended'), () => errorResponse(ERROR_CODES.ORGANIZATION_SUSPENDED)),
    );
  });

  test('marks the session without a refresh, and the page still gets the error', async () => {
    await expect(axiosClient.get('/suspended')).rejects.toMatchObject({
      response: { status: 403 },
    });
    expect(auth().organizationSuspended).toBe(true);
    expect(refreshCalls).toBe(0);
  });

  test('a refresh for the same organization keeps the mark; another session clears it', async () => {
    await axiosClient.get('/suspended').catch(() => {});
    store.dispatch(sessionSet(makeSession({ accessToken: 'refreshed' })));
    expect(auth().organizationSuspended).toBe(true);
    store.dispatch(sessionSet(makeSession({ organization: { id: 2, name: 'Other' } })));
    expect(auth().organizationSuspended).toBe(false);
  });

  test('logging out clears it', async () => {
    await axiosClient.get('/suspended').catch(() => {});
    store.dispatch(sessionEnded());
    expect(auth().organizationSuspended).toBe(false);
  });

  test('an answer for a token that was replaced meanwhile does not mark the new session', async () => {
    server.use(
      http.get(apiUrl('/suspended'), () => {
        // Another user logs in while this answer is on its way.
        store.dispatch(sessionSet(makeSession({ accessToken: 'other', user: { id: 9 } })));
        return errorResponse(ERROR_CODES.ORGANIZATION_SUSPENDED);
      }),
    );
    await axiosClient.get('/suspended').catch(() => {});
    expect(auth().accessToken).toBe('other');
    expect(auth().organizationSuspended).toBe(false);
  });
});
