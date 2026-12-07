import { ERROR_CODES, milestoneMessages as m } from '@construction/shared';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { Route, Routes } from 'react-router';
import { ProjectRoute } from '../../../../routes/ProjectRoute.jsx';
import { renderWithProviders } from '../../../../test/renderWithProviders.jsx';
import { apiUrl, errorResponse, server } from '../../../../test/server.js';
import { makeSession } from '../../../../test/session.js';
import { ProjectDetail } from '../ProjectDetail.jsx';

const PROJECT = { id: 7, code: 'PRJ-007', name: 'ABC Residential Tower', status: 'planning' };
const FOUNDATION = {
  id: 1,
  gateCode: 'GATE-01',
  name: 'Foundation Completion',
  description: 'Foundation work certified',
  plannedDate: '2027-11-30',
  status: 'upcoming',
  actualDate: null,
  criticalPathGate: true,
};

function answer({ milestones = [FOUNDATION], post, put, remove } = {}) {
  const asked = { loads: 0, posts: [], puts: [], deletes: [] };
  const json = (data, status = 200) => HttpResponse.json({ success: true, data }, { status });
  server.use(
    http.get(apiUrl('/projects/:id'), () => json(PROJECT)),
    http.get(apiUrl('/projects/:id/partners'), () =>
      HttpResponse.json({ success: true, data: [], meta: { total: 0 } }),
    ),
    http.get(apiUrl('/projects/:id/milestones'), () => {
      asked.loads += 1;
      return HttpResponse.json({
        success: true,
        data: milestones,
        meta: { total: milestones.length },
      });
    }),
    http.post(apiUrl('/projects/:id/milestones'), async ({ request }) => {
      const body = await request.json();
      asked.posts.push(body);
      return post ? post(body) : json({ ...FOUNDATION, ...body, id: 2, gateCode: 'GATE-02' }, 201);
    }),
    http.put(apiUrl('/projects/:id/milestones/:milestoneId'), async ({ request, params }) => {
      const body = await request.json();
      asked.puts.push({ milestoneId: params.milestoneId, ...body });
      return put ? put(body) : json({ ...FOUNDATION, ...body });
    }),
    http.delete(apiUrl('/projects/:id/milestones/:milestoneId'), ({ params }) => {
      asked.deletes.push(params.milestoneId);
      return remove ? remove() : new HttpResponse(null, { status: 204 });
    }),
  );
  return asked;
}

function open({ permissions = ['projects.view', 'milestones.manage'] } = {}) {
  return renderWithProviders(
    <Routes>
      <Route path="/projects/:projectId" element={<ProjectRoute />}>
        <Route index element={<ProjectDetail />} />
      </Route>
    </Routes>,
    { path: '/projects/7', preloadedState: { auth: makeSession({ permissions }) } },
  );
}

async function openAdd() {
  await userEvent.click(await screen.findByRole('button', { name: '+ Add Milestone' }));
  return screen.getByRole('dialog', { name: 'Add Milestone' });
}

/** A date input takes its value as one change, as the browser's picker does. */
const pickDate = (field, value) => fireEvent.change(field, { target: { value } });

async function paste(field, text) {
  await userEvent.click(field);
  await userEvent.paste(text);
}

const save = (dialog, name) => userEvent.click(within(dialog).getByRole('button', { name }));

describe('Add Milestone', () => {
  test('starts empty at Upcoming, the gate unticked, with no actual date', async () => {
    answer();
    open();
    const dialog = await openAdd();
    expect(dialog).toHaveTextContent('Define a major project gate');
    expect(within(dialog).getByLabelText('Milestone Name')).toHaveValue('');
    expect(within(dialog).getByLabelText('Planned Start')).toHaveValue('');
    expect(within(dialog).getByLabelText('Status')).toHaveValue('upcoming');
    expect(within(dialog).getByRole('checkbox', { name: /Critical Path Gate/ })).not.toBeChecked();
    expect(within(dialog).queryByLabelText('Actual Date')).not.toBeInTheDocument();
  });

  test('saves the milestone and loads the table again', async () => {
    const asked = answer();
    open();
    const dialog = await openAdd();
    await paste(within(dialog).getByLabelText('Milestone Name'), 'Roof Slab');
    await paste(within(dialog).getByLabelText('Description'), 'Top slab cast');
    pickDate(within(dialog).getByLabelText('Planned Start'), '2027-06-30');
    await userEvent.click(within(dialog).getByRole('checkbox', { name: /Critical Path Gate/ }));
    await save(dialog, 'Add Milestone');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(asked.posts).toEqual([
      {
        name: 'Roof Slab',
        description: 'Top slab cast',
        plannedDate: '2027-06-30',
        status: 'upcoming',
        // Not asked for unless Completed: the shared schema sends it empty.
        actualDate: null,
        criticalPathGate: true,
      },
    ]);
    expect(asked.loads).toBe(2);
  });

  test('Completed asks for the actual date, which is required and sent', async () => {
    const asked = answer();
    open();
    const dialog = await openAdd();
    await paste(within(dialog).getByLabelText('Milestone Name'), 'Piling');
    pickDate(within(dialog).getByLabelText('Planned Start'), '2026-01-10');
    await userEvent.selectOptions(within(dialog).getByLabelText('Status'), 'completed');
    const actual = within(dialog).getByLabelText('Actual Date');
    await save(dialog, 'Add Milestone');
    expect(await within(dialog).findByText(m.actualDate.required)).toBeVisible();
    expect(actual).toHaveAttribute('aria-invalid', 'true');
    pickDate(actual, '2026-01-12');
    await save(dialog, 'Add Milestone');
    await waitFor(() => expect(asked.posts).toHaveLength(1));
    expect(asked.posts[0]).toMatchObject({ status: 'completed', actualDate: '2026-01-12' });
  });

  test('an actual date after today shows the shared message', async () => {
    answer();
    open();
    const dialog = await openAdd();
    await userEvent.selectOptions(within(dialog).getByLabelText('Status'), 'completed');
    pickDate(within(dialog).getByLabelText('Actual Date'), '2999-01-01');
    await save(dialog, 'Add Milestone');
    expect(await within(dialog).findByText(m.actualDate.future)).toBeVisible();
  });

  test('empty name and date show the shared messages; nothing is sent', async () => {
    const asked = answer();
    open();
    const dialog = await openAdd();
    await save(dialog, 'Add Milestone');
    expect(await within(dialog).findByText(m.name.required)).toBeVisible();
    expect(within(dialog).getByText(m.plannedDate.invalid)).toBeVisible();
    expect(asked.posts).toHaveLength(0);
  });

  test('an API field error shows under its field', async () => {
    answer({
      post: () =>
        HttpResponse.json(
          {
            success: false,
            error: {
              code: ERROR_CODES.VALIDATION_ERROR.code,
              message: ERROR_CODES.VALIDATION_ERROR.message,
              fields: { name: [m.name.max] },
            },
          },
          { status: ERROR_CODES.VALIDATION_ERROR.status },
        ),
    });
    open();
    const dialog = await openAdd();
    await paste(within(dialog).getByLabelText('Milestone Name'), 'Roof');
    pickDate(within(dialog).getByLabelText('Planned Start'), '2027-06-30');
    await save(dialog, 'Add Milestone');
    const message = await within(dialog).findByText(m.name.max);
    expect(within(dialog).getByLabelText('Milestone Name')).toHaveAttribute(
      'aria-describedby',
      expect.stringContaining(message.id),
    );
  });

  test('the empty state button opens the same dialog', async () => {
    answer({ milestones: [] });
    open();
    await userEvent.click(await screen.findByRole('button', { name: 'Add Milestones' }));
    expect(screen.getByRole('dialog', { name: 'Add Milestone' })).toBeVisible();
  });
});

describe('Edit and Delete', () => {
  test('Edit shows the gate code under the title and the values; saves without the code', async () => {
    const asked = answer();
    open();
    await userEvent.click(
      await screen.findByRole('button', { name: 'Actions for Foundation Completion' }),
    );
    await userEvent.click(screen.getByRole('menuitem', { name: 'Edit' }));
    const dialog = screen.getByRole('dialog', { name: 'Edit Milestone' });
    expect(dialog).toHaveAccessibleDescription('GATE-01');
    expect(within(dialog).getByLabelText('Milestone Name')).toHaveValue('Foundation Completion');
    expect(within(dialog).getByLabelText('Planned Start')).toHaveValue('2027-11-30');
    expect(within(dialog).getByRole('checkbox', { name: /Critical Path Gate/ })).toBeChecked();
    await userEvent.selectOptions(within(dialog).getByLabelText('Status'), 'delayed');
    await save(dialog, 'Save Changes');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(asked.puts).toEqual([
      {
        milestoneId: '1',
        name: 'Foundation Completion',
        description: 'Foundation work certified',
        plannedDate: '2027-11-30',
        status: 'delayed',
        actualDate: null,
        criticalPathGate: true,
      },
    ]);
  });

  test('Delete asks "Delete <name> (GATE-01)?" and deletes', async () => {
    const asked = answer();
    open();
    await userEvent.click(
      await screen.findByRole('button', { name: 'Actions for Foundation Completion' }),
    );
    await userEvent.click(screen.getByRole('menuitem', { name: 'Delete' }));
    const dialog = screen.getByRole('dialog', { name: 'Delete Foundation Completion (GATE-01)?' });
    await save(dialog, 'Delete');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(asked.deletes).toEqual(['1']);
    expect(asked.loads).toBe(2);
  });

  test('a failed delete stays in the dialog; Cancel deletes nothing', async () => {
    const asked = answer({ remove: () => errorResponse(ERROR_CODES.NOT_FOUND) });
    open();
    await userEvent.click(
      await screen.findByRole('button', { name: 'Actions for Foundation Completion' }),
    );
    await userEvent.click(screen.getByRole('menuitem', { name: 'Delete' }));
    const dialog = screen.getByRole('dialog');
    await save(dialog, 'Delete');
    expect(await within(dialog).findByRole('alert')).toHaveTextContent(
      ERROR_CODES.NOT_FOUND.message,
    );
    await save(dialog, 'Cancel');
    expect(asked.deletes).toEqual(['1']);
  });

  test('without milestones.manage there is no add button and no row menu', async () => {
    answer();
    open({ permissions: ['projects.view'] });
    await screen.findByText('Foundation Completion');
    expect(screen.queryByRole('button', { name: '+ Add Milestone' })).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Actions for Foundation Completion' }),
    ).not.toBeInTheDocument();
  });
});
