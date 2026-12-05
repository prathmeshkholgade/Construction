import { authMessages, commonMessages, ERROR_CODES } from '@construction/shared';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { delay, http, HttpResponse } from 'msw';
import { StrictMode } from 'react';
import { renderWithProviders } from '../../test/renderWithProviders.jsx';
import { apiUrl, errorResponse, server } from '../../test/server.js';
import { makeSession } from '../../test/session.js';
import { App } from '../App.jsx';

let calls;
const answerRefresh = (answer) =>
  server.use(
    http.post(apiUrl('/auth/refresh'), async () => {
      calls += 1;
      await delay(20);
      return answer();
    }),
  );
const open = (path) =>
  renderWithProviders(
    <StrictMode>
      <App />
    </StrictMode>,
    { path },
  );
const loginPage = { name: 'Welcome Back' };

beforeEach(() => {
  calls = 0;
});

test('a reload keeps the user on the page, asks once and never shows the login page', async () => {
  answerRefresh(() => HttpResponse.json({ success: true, data: makeSession() }));
  const { store } = open('/projects');
  expect(screen.getByRole('status')).toHaveTextContent('Loading…');
  expect(screen.queryByRole('heading', loginPage)).not.toBeInTheDocument();
  expect(await screen.findByRole('heading', { name: 'Projects' })).toBeInTheDocument();
  expect(calls).toBe(1);
  expect(store.getState().auth).toMatchObject(makeSession());
});

test('a visitor gets the login page without a message', async () => {
  answerRefresh(() => errorResponse(ERROR_CODES.UNAUTHORIZED));
  open('/projects');
  expect(await screen.findByRole('heading', loginPage)).toBeInTheDocument();
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
});

test('someone whose session has ended is told so', async () => {
  answerRefresh(() => errorResponse(ERROR_CODES.SESSION_ENDED));
  open('/projects');
  expect(await screen.findByRole('heading', loginPage)).toBeInTheDocument();
  expect(screen.getByRole('alert')).toHaveTextContent(authMessages.sessionEnded);
});

test('without a connection nobody is logged out, and it can be tried again', async () => {
  answerRefresh(() => HttpResponse.error());
  open('/projects');
  expect(await screen.findByRole('alert')).toHaveTextContent(commonMessages.networkError);
  answerRefresh(() => HttpResponse.json({ success: true, data: makeSession() }));
  await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
  expect(await screen.findByRole('heading', { name: 'Projects' })).toBeInTheDocument();
});
