import { ERROR_CODES, LIMITS, projectMessages as pm } from '@construction/shared';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { Route, Routes } from 'react-router';
import { ProjectRoute } from '../../../../routes/ProjectRoute.jsx';
import { renderWithProviders } from '../../../../test/renderWithProviders.jsx';
import { apiUrl, errorResponse, server } from '../../../../test/server.js';
import { makeSession } from '../../../../test/session.js';
import { EditProject } from '../EditProject.jsx';

const PROJECT = {
  id: 7,
  code: 'PRJ-007',
  name: 'ABC Residential Tower',
  type: 'residential',
  location: 'Bhopal, Madhya Pradesh',
  value: '250000000.00',
  currency: 'INR',
  startDate: '2026-10-01',
  expectedCompletionDate: '2028-09-30',
  description: 'Construction of a multi-storey residential development.',
  status: 'in_progress',
  clientName: 'ABC Enterprise',
  projectManagerName: null,
  executionStage: 'substructure_works',
};

/** Answers GET and PUT /projects/7. put(body) answers the save; the saved bodies are kept. */
function answer({ put } = {}) {
  const saved = [];
  let current = PROJECT;
  server.use(
    http.get(apiUrl('/projects/:id'), () => HttpResponse.json({ success: true, data: current })),
    http.put(apiUrl('/projects/:id'), async ({ request }) => {
      const body = await request.json();
      saved.push(body);
      if (put) return put(body);
      current = { ...current, ...body };
      return HttpResponse.json({ success: true, data: current });
    }),
  );
  return saved;
}

function open({ permissions = ['projects.view', 'projects.edit'] } = {}) {
  return renderWithProviders(
    <Routes>
      <Route path="/projects/:projectId" element={<ProjectRoute />}>
        <Route index element={<p>Project page</p>} />
        <Route path="edit" element={<EditProject />} />
      </Route>
    </Routes>,
    {
      path: '/projects/7/edit',
      preloadedState: {
        auth: makeSession({
          organization: { id: 1, name: 'Example Builders', role: 'Administrator' },
          permissions,
        }),
      },
    },
  );
}

const save = () => userEvent.click(screen.getByRole('button', { name: 'Save Changes' }));

test('the title shows the code; the two parts show the current values', async () => {
  answer();
  open();
  const title = await screen.findByRole('heading', { level: 2, name: 'Edit Project' });
  expect(within(title.parentElement).getByText('PRJ-007')).toBeVisible();
  expect(screen.getByRole('heading', { level: 3, name: 'Project Information' })).toBeVisible();
  expect(screen.getByRole('heading', { level: 3, name: 'Client and Progress' })).toBeVisible();
  expect(screen.getByText('Part 01')).toBeVisible();
  expect(screen.getByText('Part 02')).toBeVisible();

  expect(screen.getByLabelText('Project Name')).toHaveValue(PROJECT.name);
  expect(screen.getByLabelText('Project Type')).toHaveValue('residential');
  expect(screen.getByLabelText('Location')).toHaveValue(PROJECT.location);
  expect(screen.getByLabelText('Start Date')).toHaveValue('2026-10-01');
  expect(screen.getByLabelText('Expected Completion')).toHaveValue('2028-09-30');
  expect(screen.getByLabelText('Description')).toHaveValue(PROJECT.description);
  expect(screen.getByLabelText('Project Owner')).toHaveValue('ABC Enterprise');
  expect(screen.getByLabelText('Project Manager')).toHaveValue('');
  expect(screen.getByLabelText('Execution Stage')).toHaveValue('substructure_works');
  expect(screen.getByLabelText('Status')).toHaveValue('in_progress');
  expect(
    screen.getByText(`${PROJECT.description.length} / ${LIMITS.project.description} characters`),
  ).toBeInTheDocument();
});

test('saving sends every field, loads the project again and opens the project page', async () => {
  const saved = answer();
  open();
  const manager = await screen.findByLabelText('Project Manager');
  await userEvent.type(manager, 'Rahul Sharma');
  await userEvent.selectOptions(screen.getByLabelText('Status'), 'on_hold');
  await save();
  expect(await screen.findByText('Project page')).toBeVisible();
  expect(saved).toHaveLength(1);
  expect(saved[0]).toMatchObject({
    name: PROJECT.name,
    type: 'residential',
    location: PROJECT.location,
    startDate: '2026-10-01',
    expectedCompletionDate: '2028-09-30',
    clientName: 'ABC Enterprise',
    projectManagerName: 'Rahul Sharma',
    executionStage: 'substructure_works',
    status: 'on_hold',
  });
  expect(Number(saved[0].value)).toBe(250000000);
  expect(saved[0]).not.toHaveProperty('code');
});

test('a field left empty shows the shared message and nothing is sent', async () => {
  const saved = answer();
  open();
  await userEvent.clear(await screen.findByLabelText('Project Name'));
  await userEvent.clear(screen.getByLabelText('Location'));
  await save();
  expect(await screen.findByText(pm.name.required)).toBeVisible();
  expect(screen.getByText(pm.location.required)).toBeVisible();
  expect(saved).toHaveLength(0);
});

test('a completion date before the start shows the shared message', async () => {
  answer();
  open();
  const completion = await screen.findByLabelText('Expected Completion');
  await userEvent.clear(completion);
  await userEvent.type(completion, '2026-01-01');
  await save();
  expect(await screen.findByText(pm.expectedCompletionDate.beforeStart)).toBeVisible();
});

test('a field error from the API is shown under its field with the same text', async () => {
  answer({
    put: () => errorResponse(ERROR_CODES.VALIDATION_ERROR, { clientName: [pm.clientName.max] }),
  });
  open();
  await screen.findByLabelText('Project Owner');
  await save();
  const message = await screen.findByText(pm.clientName.max);
  expect(screen.getByLabelText('Project Owner')).toHaveAttribute(
    'aria-describedby',
    expect.stringContaining(message.id),
  );
  expect(screen.queryByText('Project page')).not.toBeInTheDocument();
});

test('an API error without fields is shown above the form', async () => {
  answer({ put: () => errorResponse(ERROR_CODES.FORBIDDEN) });
  open();
  await screen.findByLabelText('Project Name');
  await save();
  expect(await screen.findByRole('alert')).toHaveTextContent(ERROR_CODES.FORBIDDEN.message);
});

test('Save is disabled while sending and a double click saves once', async () => {
  let release;
  const wait = new Promise((resolve) => {
    release = resolve;
  });
  const saved = answer({
    put: async (body) => {
      await wait;
      return HttpResponse.json({ success: true, data: { ...PROJECT, ...body } });
    },
  });
  open();
  const button = await screen.findByRole('button', { name: 'Save Changes' });
  await userEvent.dblClick(button);
  await waitFor(() => expect(button).toBeDisabled());
  release();
  expect(await screen.findByText('Project page')).toBeVisible();
  expect(saved).toHaveLength(1);
});

test('"Back" and the back arrow return to the project page without saving', async () => {
  const saved = answer();
  open();
  await userEvent.click(await screen.findByRole('link', { name: 'Back' }));
  expect(await screen.findByText('Project page')).toBeVisible();
  expect(saved).toHaveLength(0);
  expect(screen.queryByRole('link', { name: 'Back to project' })).not.toBeInTheDocument();
});

test('the back arrow links to the project page', async () => {
  answer();
  open();
  expect(await screen.findByRole('link', { name: 'Back to project' })).toHaveAttribute(
    'href',
    '/projects/7',
  );
});

test('without projects.edit the page says there is no access and shows no form', async () => {
  answer();
  open({ permissions: ['projects.view'] });
  expect(await screen.findByRole('alert')).toHaveTextContent(ERROR_CODES.FORBIDDEN.message);
  expect(screen.queryByRole('button', { name: 'Save Changes' })).not.toBeInTheDocument();
  expect(screen.queryByLabelText('Project Name')).not.toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Back' })).toHaveAttribute('href', '/projects/7');
});
