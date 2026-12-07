import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { Route, Routes } from 'react-router';
import { useOpenProject } from '../../../hooks/useOpenProject.js';
import { AppRoutes } from '../../../routes/AppRoutes.jsx';
import { ProjectRoute } from '../../../routes/ProjectRoute.jsx';
import { renderWithProviders } from '../../../test/renderWithProviders.jsx';
import { apiUrl, server } from '../../../test/server.js';
import { makeSession } from '../../../test/session.js';

const PROJECT = { id: 7, code: 'PRJ-007', name: 'Skyline Residency', status: 'planning' };

function answerProject() {
  const asked = [];
  server.use(
    http.get(apiUrl('/projects/:id'), ({ params }) => {
      asked.push(params.id);
      return HttpResponse.json({ success: true, data: { ...PROJECT, id: Number(params.id) } });
    }),
  );
  return asked;
}
const session = () =>
  makeSession({
    organization: { id: 1, name: 'Example Builders', role: 'Super Administrator' },
    permissions: ['projects.view'],
  });
const open = (path) =>
  renderWithProviders(<AppRoutes />, { path, preloadedState: { auth: session() } });
const nav = () => screen.getByRole('navigation', { name: 'Main' });

// The project page (project module) is titled with the project's name; Project Structure is
// still a placeholder.
test.each([
  ['/projects/7', 'Project', 'Skyline Residency'],
  ['/projects/7/structure', 'Project Structure', 'Project Structure'],
])('%s shows its page in the app layout, with its entry marked', async (path, name, title) => {
  answerProject();
  open(path);
  expect(await screen.findByRole('heading', { level: 2, name: title })).toBeVisible();
  expect(screen.getByRole('heading', { level: 1, name: 'Skyline Residency' })).toBeVisible();
  expect(within(nav()).getByRole('link', { name })).toHaveAttribute('aria-current', 'page');
  expect(within(nav()).getByRole('link', { name: 'Dashboard' })).not.toHaveAttribute(
    'aria-current',
  );
  // "Project" is not marked on the Project Structure pages, and the other way round.
  const other = name === 'Project' ? 'Project Structure' : 'Project';
  expect(within(nav()).getByRole('link', { name: other })).not.toHaveAttribute('aria-current');
});

test('the sidebar moves between the pages of the selected project and loads it only once', async () => {
  const asked = answerProject();
  open('/projects/7/dashboard');
  await screen.findByRole('heading', { name: 'Start With Project Structure' });

  await userEvent.click(within(nav()).getByRole('link', { name: 'Project' }));
  expect(await screen.findByRole('heading', { level: 2, name: 'Skyline Residency' })).toBeVisible();
  await userEvent.click(within(nav()).getByRole('link', { name: 'Project Structure' }));
  expect(await screen.findByRole('heading', { level: 2, name: 'Project Structure' })).toBeVisible();
  await userEvent.click(within(nav()).getByRole('link', { name: 'Dashboard' }));
  expect(
    await screen.findByRole('heading', { name: 'Start With Project Structure' }),
  ).toBeVisible();

  expect(asked).toEqual(['7']);
});

test('the links follow the project in the address', async () => {
  answerProject();
  open('/projects/12/structure');
  await screen.findByRole('heading', { level: 2, name: 'Project Structure' });
  expect(within(nav()).getByRole('link', { name: 'Project' })).toHaveAttribute(
    'href',
    '/projects/12',
  );
  expect(within(nav()).getByRole('link', { name: 'Dashboard' })).toHaveAttribute(
    'href',
    '/projects/12/dashboard',
  );
});

test('the menu of small screens closes when a page is chosen', async () => {
  answerProject();
  open('/projects/7/dashboard');
  await screen.findByRole('heading', { level: 1, name: 'Skyline Residency' });
  await userEvent.click(screen.getByRole('button', { name: 'Open menu' }));
  const menu = screen.getByRole('dialog', { name: 'Menu' });
  await userEvent.click(within(menu).getByRole('link', { name: 'Project Structure' }));
  expect(screen.queryByRole('dialog', { name: 'Menu' })).not.toBeInTheDocument();
  expect(await screen.findByRole('heading', { level: 2, name: 'Project Structure' })).toBeVisible();
});

test('a page reads the open project with useOpenProject, and can load it again', async () => {
  const asked = answerProject();
  function ProjectName() {
    const { project, reloadProject } = useOpenProject();
    return (
      <button type="button" onClick={reloadProject}>
        {project.code}
      </button>
    );
  }
  renderWithProviders(
    <Routes>
      <Route path="/projects/:projectId" element={<ProjectRoute />}>
        <Route index element={<ProjectName />} />
      </Route>
    </Routes>,
    { path: '/projects/7', preloadedState: { auth: session() } },
  );
  await userEvent.click(await screen.findByRole('button', { name: 'PRJ-007' }));
  expect(await screen.findByRole('button', { name: 'PRJ-007' })).toBeVisible();
  expect(asked).toEqual(['7', '7']);
});
