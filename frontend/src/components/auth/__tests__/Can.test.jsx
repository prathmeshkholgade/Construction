import { PERMISSIONS } from '@construction/shared';
import { act, screen } from '@testing-library/react';
import { usePermission } from '../../../hooks/usePermission.js';
import { sessionSet } from '../../../slices/authSlice.js';
import { renderWithProviders } from '../../../test/renderWithProviders.jsx';
import { makeSession } from '../../../test/session.js';
import { Can } from '../Can.jsx';

const withPermissions = (permissions) => ({ auth: makeSession({ permissions }) });

function CreateButton() {
  return usePermission(PERMISSIONS.projectsCreate) ? (
    <button type="button">New project</button>
  ) : null;
}

test('usePermission is true only for a permission of the session', () => {
  renderWithProviders(<CreateButton />, {
    preloadedState: withPermissions([PERMISSIONS.projectsView, PERMISSIONS.projectsCreate]),
  });
  expect(screen.getByRole('button', { name: 'New project' })).toBeInTheDocument();
});

test.each([
  ['with another permission', withPermissions([PERMISSIONS.projectsView])],
  ['without permissions', withPermissions([])],
  ['without a session', undefined],
])('usePermission hides the part %s', (_name, preloadedState) => {
  renderWithProviders(<CreateButton />, { preloadedState });
  expect(screen.queryByRole('button', { name: 'New project' })).not.toBeInTheDocument();
});

test('Can shows its children with the permission, else the fallback', () => {
  renderWithProviders(
    <>
      <Can permission={PERMISSIONS.projectsEdit}>
        <p>Edit</p>
      </Can>
      <Can permission={PERMISSIONS.membersManage} fallback={<p>Ask an administrator</p>}>
        <p>Manage members</p>
      </Can>
    </>,
    { preloadedState: withPermissions([PERMISSIONS.projectsEdit]) },
  );
  expect(screen.getByText('Edit')).toBeInTheDocument();
  expect(screen.queryByText('Manage members')).not.toBeInTheDocument();
  expect(screen.getByText('Ask an administrator')).toBeInTheDocument();
});

test('Can follows a new session at once', () => {
  const { store } = renderWithProviders(
    <Can permission={PERMISSIONS.projectsCreate}>
      <p>Create</p>
    </Can>,
    { preloadedState: withPermissions([PERMISSIONS.projectsCreate]) },
  );
  expect(screen.getByText('Create')).toBeInTheDocument();
  act(() => store.dispatch(sessionSet(makeSession({ permissions: [PERMISSIONS.projectsView] }))));
  expect(screen.queryByText('Create')).not.toBeInTheDocument();
});
