import {
  ERROR_CODES,
  partnerMessages as m,
  partnerContactMessages as cm,
} from '@construction/shared';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { Route, Routes } from 'react-router';
import { ProjectDetail } from '../../../pages/project/ProjectDetail/ProjectDetail.jsx';
import { ProjectRoute } from '../../../routes/ProjectRoute.jsx';
import { renderWithProviders } from '../../../test/renderWithProviders.jsx';
import { apiUrl, errorResponse, server } from '../../../test/server.js';
import { makeSession } from '../../../test/session.js';

const PROJECT = {
  id: 7,
  code: 'PRJ-007',
  name: 'ABC Residential Tower',
  type: 'residential',
  location: 'Bhopal',
  value: '1000.00',
  startDate: '2026-10-01',
  expectedCompletionDate: '2028-09-30',
  description: null,
  status: 'in_progress',
  clientName: null,
  projectManagerName: null,
  executionStage: 'planning',
};
const AVAILABLE = [
  { id: 21, code: 'PTR-004', name: 'Apex Infra', type: 'contractor' },
  { id: 22, code: 'PTR-005', name: 'Delta Consultants', type: 'consultant' },
];

/** Answers the project, its lists, the available partners and the add. */
function answer({ available = AVAILABLE, total, add } = {}) {
  const asked = { partners: 0, searches: [], added: [] };
  server.use(
    http.get(apiUrl('/projects/:id'), () => HttpResponse.json({ success: true, data: PROJECT })),
    http.get(apiUrl('/projects/:id/partners'), () => {
      asked.partners += 1;
      return HttpResponse.json({ success: true, data: [], meta: { total: 0, activeCount: 0 } });
    }),
    http.get(apiUrl('/projects/:id/partners/available'), ({ request }) => {
      const search = new URL(request.url).searchParams.get('search') ?? '';
      asked.searches.push(search);
      const data = available.filter((p) => p.name.toLowerCase().includes(search.toLowerCase()));
      return HttpResponse.json({ success: true, data, meta: { total: total ?? data.length } });
    }),
    http.post(apiUrl('/projects/:id/partners'), async ({ request }) => {
      const body = await request.json();
      asked.added.push(body);
      if (add) return add(body);
      return HttpResponse.json(
        { success: true, data: { partnerId: body.partnerId } },
        { status: 201 },
      );
    }),
  );
  return asked;
}

function open() {
  return renderWithProviders(
    <Routes>
      <Route path="/projects/:projectId" element={<ProjectRoute />}>
        <Route index element={<ProjectDetail />} />
        <Route path="organizations/new" element={<p>Add Organization page</p>} />
      </Route>
    </Routes>,
    {
      path: '/projects/7',
      preloadedState: {
        auth: makeSession({ permissions: ['projects.view', 'partners.manage'] }),
      },
    },
  );
}

async function openDialog() {
  await userEvent.click(await screen.findByRole('button', { name: '+ Add Organization' }));
  return screen.findByRole('dialog', { name: 'Add Organization' });
}

test('choosing a partner with its roles saves it and loads the table again', async () => {
  const asked = answer();
  open();
  const dialog = await openDialog();
  await userEvent.click(await within(dialog).findByRole('radio', { name: /Delta Consultants/ }));
  expect(within(dialog).getByText('Consultant · PTR-005')).toBeVisible();
  await userEvent.selectOptions(
    within(dialog).getByLabelText('Organization Role'),
    'structural_consultant',
  );
  await userEvent.type(within(dialog).getByLabelText('Project Role'), 'Design lead');
  await userEvent.click(within(dialog).getByRole('button', { name: 'Add Organization' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  expect(asked.added).toEqual([
    { partnerId: 22, partnerRole: 'structural_consultant', projectRole: 'Design lead' },
  ]);
  expect(asked.partners).toBe(2);
});

test('the empty state button opens the same dialog; Cancel closes it without saving', async () => {
  const asked = answer();
  open();
  await userEvent.click(await screen.findByRole('button', { name: 'Add Organization' }));
  const dialog = await screen.findByRole('dialog', { name: 'Add Organization' });
  await userEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  expect(asked.added).toHaveLength(0);
});

test('typing searches the available partners', async () => {
  const asked = answer();
  open();
  const dialog = await openDialog();
  await within(dialog).findByRole('radio', { name: /Apex Infra/ });
  await userEvent.type(
    within(dialog).getByRole('searchbox', { name: 'Search organizations' }),
    'delta',
  );
  expect(await within(dialog).findByRole('radio', { name: /Delta Consultants/ })).toBeVisible();
  expect(within(dialog).queryByRole('radio', { name: /Apex Infra/ })).not.toBeInTheDocument();
  expect(asked.searches.at(-1)).toBe('delta');
});

test('more matches than the list shows the shared "refine your search" line', async () => {
  answer({ total: 120 });
  open();
  const dialog = await openDialog();
  expect(await within(dialog).findByText(m.moreResults)).toBeVisible();
});

test('with no partner left it offers "Add a new organization" and cannot save', async () => {
  answer({ available: [] });
  open();
  const dialog = await openDialog();
  expect(await within(dialog).findByText('No organization left to choose')).toBeVisible();
  expect(within(dialog).getByRole('link', { name: 'Add a new organization' })).toHaveAttribute(
    'href',
    '/projects/7/organizations/new',
  );
  expect(within(dialog).getByRole('button', { name: 'Add Organization' })).toBeDisabled();
});

test('"Not in the list?" goes to the Add Organization page', async () => {
  answer();
  open();
  const dialog = await openDialog();
  await within(dialog).findByRole('radio', { name: /Apex Infra/ });
  await userEvent.click(within(dialog).getByRole('link', { name: 'Add a new organization' }));
  expect(await screen.findByText('Add Organization page')).toBeVisible();
});

test('nothing chosen shows the shared messages and sends nothing', async () => {
  const asked = answer();
  open();
  const dialog = await openDialog();
  await within(dialog).findByRole('radio', { name: /Apex Infra/ });
  await userEvent.type(within(dialog).getByLabelText('Project Role'), 'x'.repeat(101));
  await userEvent.click(within(dialog).getByRole('button', { name: 'Add Organization' }));
  expect(await within(dialog).findByText(m.partnerId.invalid)).toBeVisible();
  expect(within(dialog).getByText(m.partnerRole.invalid)).toBeVisible();
  expect(within(dialog).getByText(cm.projectRole.max)).toBeVisible();
  expect(asked.added).toHaveLength(0);
});

test('an API field error is shown under its field with the same text', async () => {
  answer({
    add: () =>
      errorResponse(ERROR_CODES.VALIDATION_ERROR, { partnerId: [m.partnerId.alreadyOnProject] }),
  });
  open();
  const dialog = await openDialog();
  await userEvent.click(await within(dialog).findByRole('radio', { name: /Apex Infra/ }));
  await userEvent.selectOptions(
    within(dialog).getByLabelText('Organization Role'),
    'main_contractor',
  );
  await userEvent.click(within(dialog).getByRole('button', { name: 'Add Organization' }));
  const message = await within(dialog).findByText(m.partnerId.alreadyOnProject);
  expect(within(dialog).getByRole('radiogroup', { name: 'Organization' })).toHaveAttribute(
    'aria-describedby',
    message.id,
  );
});

test('a list that cannot load shows "Try again", which loads it again', async () => {
  const asked = answer();
  let fail = true;
  server.use(
    http.get(apiUrl('/projects/:id/partners/available'), () => {
      asked.searches.push('');
      if (fail) return errorResponse(ERROR_CODES.INTERNAL_ERROR);
      return HttpResponse.json({ success: true, data: AVAILABLE, meta: { total: 2 } });
    }),
  );
  open();
  const dialog = await openDialog();
  fail = false;
  await userEvent.click(await within(dialog).findByRole('button', { name: 'Try again' }));
  expect(await within(dialog).findByRole('radio', { name: /Apex Infra/ })).toBeVisible();
});
