import { commonMessages, ERROR_CODES, PERMISSIONS } from '@construction/shared';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { AppRoutes } from '../../../../routes/AppRoutes.jsx';
import { renderWithProviders } from '../../../../test/renderWithProviders.jsx';
import { apiUrl, errorResponse, server } from '../../../../test/server.js';
import { makeSession } from '../../../../test/session.js';

const project = (id, changes) => ({
  id,
  code: `PRJ-${String(id).padStart(3, '0')}`,
  name: `Project ${id}`,
  type: 'residential',
  location: 'Pune, Maharashtra',
  value: '250000000.00',
  currency: 'INR',
  startDate: '2026-01-01',
  expectedCompletionDate: '2027-12-31',
  description: null,
  status: 'planning',
  progressPercent: 0,
  createdAt: '2026-12-05T10:00:00.000Z',
  ...changes,
});
const answer = (projects, meta) =>
  HttpResponse.json({
    success: true,
    data: projects,
    meta: { page: 1, pageSize: 20, total: projects.length, activeCount: projects.length, ...meta },
  });
function answerList(respond) {
  const queries = [];
  server.use(
    http.get(apiUrl('/projects'), ({ request }) => {
      const query = Object.fromEntries(new URL(request.url).searchParams);
      queries.push(query);
      return respond(queries.length, query);
    }),
  );
  return queries;
}
const open = ({
  path = '/projects',
  permissions = [PERMISSIONS.projectsView, PERMISSIONS.projectsCreate],
} = {}) =>
  renderWithProviders(<AppRoutes />, {
    path,
    preloadedState: { auth: makeSession({ permissions }) },
  });
const cards = () => screen.getAllByRole('listitem');

test('lists the projects with the fields and badge of Figma, newest first as sent', async () => {
  answerList(() =>
    answer(
      [
        project(2, {
          name: 'Commercial Complex',
          type: 'mixed_use',
          location: 'Indore, Madhya Pradesh',
          status: 'in_progress',
          progressPercent: 65,
        }),
        project(1, { name: 'ABC Residential Tower' }),
      ],
      { activeCount: 3, total: 2 },
    ),
  );
  open();
  expect(screen.getByRole('status')).toHaveTextContent('Loading projects…');
  expect(await screen.findByText('3 Active Projects')).toBeInTheDocument();
  const [first, second] = cards();
  expect(within(first).getByRole('heading', { name: 'Commercial Complex' })).toBeInTheDocument();
  expect(first).toHaveTextContent('PRJ-002');
  expect(first).toHaveTextContent('Mixed Use');
  expect(first).toHaveTextContent('Indore, Madhya Pradesh');
  expect(first).toHaveTextContent('In Progress');
  expect(first).toHaveTextContent('65% Progress');
  expect(second).toHaveTextContent('Planning');
  expect(screen.queryByRole('button', { name: /more|⋮/i })).not.toBeInTheDocument();
  expect(screen.queryByRole('navigation', { name: 'Pages' })).not.toBeInTheDocument();
});

test('"1 Active Project" in the singular', async () => {
  answerList(() => answer([project(1, { status: 'in_progress' })], { activeCount: 1 }));
  open();
  expect(await screen.findByText('1 Active Project')).toBeInTheDocument();
});

test('"Open Project" goes to the dashboard address of that project', async () => {
  answerList(() => answer([project(7, { name: 'Tower Seven' })]));
  open();
  const link = await screen.findByRole('link', { name: 'Open Project' });
  expect(link).toHaveAccessibleDescription('Tower Seven');
  expect(link).toHaveAttribute('href', '/projects/7/dashboard');
  await userEvent.click(link);
  expect(
    await screen.findByRole('heading', { level: 1, name: 'Example Project' }),
  ).toBeInTheDocument();
});

test('"Create Project" is shown only with projects.create', async () => {
  answerList(() => answer([project(1)]));
  const { unmount } = open();
  await screen.findByText('Project 1');
  expect(screen.getByRole('link', { name: 'Create Project' })).toHaveAttribute(
    'href',
    '/projects/new',
  );
  unmount();
  open({ permissions: [PERMISSIONS.projectsView] });
  await screen.findByText('Project 1');
  expect(screen.queryByRole('link', { name: 'Create Project' })).not.toBeInTheDocument();
});

test.each([
  [[PERMISSIONS.projectsView, PERMISSIONS.projectsCreate], 2, 'Create the first project'],
  [[PERMISSIONS.projectsView], 0, 'will appear here'],
])('empty, with permissions %j', async (permissions, createLinks, text) => {
  answerList(() => answer([], { activeCount: 0 }));
  open({ permissions });
  expect(await screen.findByRole('heading', { name: 'No projects yet' })).toBeInTheDocument();
  expect(screen.getByText(new RegExp(text))).toBeInTheDocument();
  expect(screen.getByText('0 Active Projects')).toBeInTheDocument();
  expect(screen.queryAllByRole('link', { name: 'Create Project' })).toHaveLength(createLinks);
});

test('"Could not load" with "Try again"', async () => {
  const queries = answerList((call) =>
    call === 1 ? errorResponse(ERROR_CODES.INTERNAL_ERROR) : answer([project(1)]),
  );
  open();
  expect(await screen.findByRole('alert')).toHaveTextContent(
    `Could not load. ${ERROR_CODES.INTERNAL_ERROR.message}`,
  );
  await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
  expect(await screen.findByText('Project 1')).toBeInTheDocument();
  expect(queries).toHaveLength(2);
});

test('paging: Next and Previous ask for the page, 20 per page', async () => {
  const many = Array.from({ length: 20 }, (_, i) => project(45 - i));
  const queries = answerList((_call, query) =>
    answer(many, { page: Number(query.page ?? 1), total: 45, activeCount: 45 }),
  );
  open();
  const pages = await screen.findByRole('navigation', { name: 'Pages' });
  expect(pages).toHaveTextContent('Page 1 of 3');
  expect(within(pages).getByRole('button', { name: 'Previous' })).toBeDisabled();
  await userEvent.click(within(pages).getByRole('button', { name: 'Next' }));
  await waitFor(() => expect(queries).toEqual([{}, { page: '2' }]));
  await userEvent.click(await screen.findByRole('button', { name: 'Previous' }));
  await waitFor(() => expect(queries).toEqual([{}, { page: '2' }, {}]));
});

test('a page that is not allowed shows the shared message of the API, and "Try again" opens page 1', async () => {
  const queries = answerList((call) =>
    call === 1
      ? errorResponse(ERROR_CODES.VALIDATION_ERROR, { page: [commonMessages.page.invalid] })
      : answer([project(1)]),
  );
  open({ path: '/projects?page=abc' });
  expect(await screen.findByRole('alert')).toHaveTextContent(commonMessages.page.invalid);
  expect(queries[0]).toEqual({ page: 'abc' });
  await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
  expect(await screen.findByText('Project 1')).toBeInTheDocument();
  expect(queries.at(-1)).toEqual({});
});
