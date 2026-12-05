import { commonMessages } from '@construction/shared';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { AppRoutes } from '../../../routes/AppRoutes.jsx';
import { renderWithProviders } from '../../../test/renderWithProviders.jsx';
import { apiUrl, server } from '../../../test/server.js';
import { makeSession } from '../../../test/session.js';

let calls;
const answerLogout = (answer) =>
  server.use(
    http.post(apiUrl('/auth/logout'), () => {
      calls += 1;
      return answer();
    }),
  );
const openDialog = async () => {
  const view = renderWithProviders(<AppRoutes />, {
    path: '/projects',
    preloadedState: { auth: makeSession() },
  });
  await userEvent.click(screen.getByRole('button', { name: 'Log out' }));
  return { ...view, dialog: screen.getByRole('dialog', { name: 'Log out?' }) };
};
const confirm = () => userEvent.click(screen.getAllByRole('button', { name: 'Log out' }).at(-1));

beforeEach(() => {
  calls = 0;
  answerLogout(() => HttpResponse.json({ success: true, data: null }));
});

test('logs out only after the confirmation, and shows the login page', async () => {
  const { store } = await openDialog();
  expect(calls).toBe(0);
  await confirm();
  expect(await screen.findByRole('heading', { name: 'Welcome Back' })).toBeInTheDocument();
  expect(calls).toBe(1);
  expect(store.getState().auth).toMatchObject({
    user: null,
    accessToken: null,
    organization: null,
  });
});

test('cancel keeps the user logged in', async () => {
  const { store, dialog } = await openDialog();
  await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
  expect(dialog).not.toBeInTheDocument();
  expect(calls).toBe(0);
  expect(store.getState().auth.user).not.toBeNull();
});

test('a failed log out is shown, because the session still exists on the server', async () => {
  answerLogout(() => HttpResponse.error());
  const { store } = await openDialog();
  await confirm();
  expect(await screen.findByRole('alert')).toHaveTextContent(commonMessages.networkError);
  expect(store.getState().auth.user).not.toBeNull();
});
