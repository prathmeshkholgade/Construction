import { screen, within } from '@testing-library/react';
import { renderWithProviders } from '../../../test/renderWithProviders.jsx';
import { makeSession } from '../../../test/session.js';
import { AppSidebar } from '../AppSidebar.jsx';

const ENTRIES = ['Dashboard', 'Project', 'Project Structure'];

function openAt(path) {
  const session = makeSession();
  renderWithProviders(<AppSidebar projectId={7} user={session.user} role="Administrator" />, {
    path,
    preloadedState: { auth: session },
  });
  return within(screen.getByRole('navigation', { name: 'Main' }));
}

// One rule for both modules: Project Structure owns /structure and below it, Project owns the
// rest below /projects/:id, Dashboard only its own page.
test.each([
  ['/projects/7', 'Project'],
  ['/projects/7/edit', 'Project'],
  ['/projects/7/organizations/new', 'Project'],
  ['/projects/7/organizations/12', 'Project'],
  ['/projects/7/organizations/12/edit', 'Project'],
  ['/projects/7/structure', 'Project Structure'],
  ['/projects/7/structure/edit', 'Project Structure'],
  ['/projects/7/dashboard', 'Dashboard'],
])('at %s only "%s" is marked', (path, marked) => {
  const nav = openAt(path);
  for (const name of ENTRIES) {
    const link = nav.getByRole('link', { name });
    if (name === marked) {
      expect(link).toHaveAttribute('aria-current', 'page');
      expect(link).toHaveClass('bg-primary');
    } else {
      expect(link).not.toHaveAttribute('aria-current');
      expect(link).not.toHaveClass('bg-primary');
    }
  }
});

test('a path that only starts like the project is not the project', () => {
  const nav = openAt('/projects/70');
  expect(nav.getByRole('link', { name: 'Project' })).not.toHaveAttribute('aria-current');
  expect(nav.getByRole('link', { name: 'Project' })).toHaveAttribute('href', '/projects/7');
});
