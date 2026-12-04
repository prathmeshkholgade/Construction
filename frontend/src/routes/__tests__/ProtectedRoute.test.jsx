import { screen } from '@testing-library/react';
import { Route, Routes } from 'react-router';
import { renderWithProviders } from '../../test/renderWithProviders.jsx';
import { ProtectedRoute } from '../ProtectedRoute.jsx';

const open = (user) =>
  renderWithProviders(
    <Routes>
      <Route path="/" element="home page" />
      <Route path="/login" element="login page" />
      <Route element={<ProtectedRoute roles={['admin']} />}>
        <Route path="/admin" element="admin page" />
      </Route>
    </Routes>,
    { path: '/admin', preloadedState: { auth: { user, accessToken: user && 'token' } } },
  );

test.each([
  ['a visitor', null, 'login page'],
  ['a user without the role', { id: 1, roles: ['staff'] }, 'home page'],
  ['a user with the role', { id: 1, roles: ['admin'] }, 'admin page'],
])('%s lands on the right page', (_name, user, expected) => {
  open(user);
  expect(screen.getByText(expected)).toBeInTheDocument();
});
