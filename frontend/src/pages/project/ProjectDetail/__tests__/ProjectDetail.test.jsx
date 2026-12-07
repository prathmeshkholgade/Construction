import { ERROR_CODES } from '@construction/shared';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { Route, Routes, useParams } from 'react-router';
import { ProjectRoute } from '../../../../routes/ProjectRoute.jsx';
import { renderWithProviders } from '../../../../test/renderWithProviders.jsx';
import { apiUrl, errorResponse, server } from '../../../../test/server.js';
import { makeSession } from '../../../../test/session.js';
import { ProjectDetail } from '../ProjectDetail.jsx';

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
const PARTNERS = [
  {
    partnerId: 11,
    code: 'PTR-001',
    name: 'ABC Construction',
    type: 'contractor',
    partnerRole: 'main_contractor',
    status: 'active',
    primaryContact: { id: 3, fullName: 'Rahul Sharma', email: 'rahul@abc.test' },
    activeMemberCount: 4,
  },
  {
    partnerId: 12,
    code: 'PTR-002',
    name: 'Zenith Steel',
    type: 'supplier',
    partnerRole: 'supplier',
    status: 'inactive',
    primaryContact: { id: 4, fullName: 'Amit Verma', email: 'amit@zenith.test' },
    activeMemberCount: 1,
  },
];
const MILESTONES = [
  {
    id: 1,
    gateCode: 'GATE-01',
    name: 'Foundation Completion',
    description: 'Foundation work certified',
    plannedDate: '2999-11-30',
    status: 'upcoming',
    actualDate: null,
    criticalPathGate: true,
  },
  {
    id: 2,
    gateCode: 'GATE-02',
    name: 'Ground Floor Completion',
    description: null,
    plannedDate: '2020-01-15',
    status: 'completed',
    actualDate: '2020-01-20',
    criticalPathGate: false,
  },
];

function answer({ project = PROJECT, partners = PARTNERS, milestones = MILESTONES } = {}) {
  const asked = { partners: 0, milestones: 0 };
  server.use(
    http.get(apiUrl('/projects/:id'), () => HttpResponse.json({ success: true, data: project })),
    http.get(apiUrl('/projects/:id/partners'), () => {
      asked.partners += 1;
      return HttpResponse.json({
        success: true,
        data: partners,
        meta: { total: partners.length, activeCount: 1 },
      });
    }),
    http.get(apiUrl('/projects/:id/milestones'), () => {
      asked.milestones += 1;
      return HttpResponse.json({
        success: true,
        data: milestones,
        meta: { total: milestones.length },
      });
    }),
  );
  return asked;
}

const ALL = ['projects.view', 'projects.edit', 'partners.manage', 'milestones.manage'];

function OrganizationPage() {
  const { partnerId } = useParams();
  return <p>Organization page {partnerId}</p>;
}

function open({ permissions = ALL } = {}) {
  return renderWithProviders(
    <Routes>
      <Route path="/projects/:projectId" element={<ProjectRoute />}>
        <Route index element={<ProjectDetail />} />
        <Route path="organizations/:partnerId" element={<OrganizationPage />} />
      </Route>
    </Routes>,
    {
      path: '/projects/7',
      preloadedState: {
        auth: makeSession({
          organization: { id: 1, name: 'Example Builders', role: 'Administrator' },
          permissions,
        }),
      },
    },
  );
}

/** The card of a section, found by its h3. */
const findCard = async (name) =>
  (await screen.findByRole('heading', { level: 3, name })).closest('section');

describe('header and project information', () => {
  test('name as h2, code, "ACTIVE", the type line and Edit Project', async () => {
    answer();
    open();
    const title = await screen.findByRole('heading', { level: 2, name: PROJECT.name });
    const header = title.closest('div').parentElement;
    expect(within(header).getByText('PRJ-007')).toBeInTheDocument();
    expect(within(header).getByText('ACTIVE')).toBeInTheDocument();
    expect(screen.getByText('Residential construction project')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Edit Project' })).toHaveAttribute(
      'href',
      '/projects/7/edit',
    );
  });

  test('the eight tiles and the description, "—" for an empty value', async () => {
    answer();
    open();
    const info = await findCard('Project Information');
    const value = (label) => within(info).getByText(label).nextElementSibling.textContent;
    expect(value('Project Owner')).toBe('ABC Enterprise');
    expect(value('Project Type')).toBe('Residential');
    expect(value('Location')).toBe('Bhopal, Madhya Pradesh');
    expect(value('Project Manager')).toBe('—');
    expect(value('Project Value')).toBe('₹25,00,00,000');
    expect(value('Start Date')).toBe('01 Oct 2026');
    expect(value('Expected Completion')).toBe('30 Sep 2028');
    expect(value('Execution Stage')).toBe('Substructure Works');
    expect(within(info).getByText(PROJECT.description)).toBeInTheDocument();
  });

  test('an empty description and value read "—"', async () => {
    answer({ project: { ...PROJECT, description: null, value: null } });
    open();
    const info = await findCard('Project Information');
    expect(within(info).getByText('Project Value').nextElementSibling).toHaveTextContent('—');
    expect(within(info).getByText('Description').nextElementSibling).toHaveTextContent('—');
  });
});

describe('Organizations table', () => {
  test('a row per partner with the agreed values (design answer 9)', async () => {
    answer();
    open();
    const card = await findCard('Organizations');
    expect(await within(card).findByRole('link', { name: 'ABC Construction' })).toHaveAttribute(
      'href',
      '/projects/7/organizations/11',
    );
    expect(
      within(card).getByText('2 assigned partner entities and prime trade firms'),
    ).toBeVisible();
    const row = within(card).getByRole('link', { name: 'ABC Construction' }).closest('tr');
    expect(row).toHaveTextContent('Main Contractor · ID #PTR-001');
    expect(row).toHaveTextContent('Contractor');
    expect(row).toHaveTextContent('4 members');
    expect(row).toHaveTextContent('Rahul Sharma');
    expect(row).toHaveTextContent('rahul@abc.test');
    const inactive = within(card).getByRole('link', { name: 'Zenith Steel' }).closest('tr');
    expect(within(inactive).getByText('INACTIVE')).toBeInTheDocument();
    expect(inactive).toHaveTextContent('1 member');
  });

  test('clicking a cell other than the name opens Organization Detail', async () => {
    answer();
    open();
    await userEvent.click(await screen.findByText('rahul@abc.test'));
    expect(await screen.findByText('Organization page 11')).toBeVisible();
  });

  test('"View Details" in the row menu opens Organization Detail', async () => {
    answer();
    open();
    await userEvent.click(await screen.findByRole('button', { name: 'Actions for Zenith Steel' }));
    await userEvent.click(screen.getByRole('menuitem', { name: 'View Details' }));
    expect(await screen.findByText('Organization page 12')).toBeVisible();
  });

  test('Deactivate in the row menu asks first, saves "inactive" and loads the list again', async () => {
    const asked = answer();
    const patches = [];
    server.use(
      http.patch(
        apiUrl('/projects/:id/partners/:partnerId/status'),
        async ({ request, params }) => {
          patches.push({ partnerId: params.partnerId, ...(await request.json()) });
          return HttpResponse.json({ success: true, data: { partnerId: 11, status: 'inactive' } });
        },
      ),
    );
    open();
    await userEvent.click(
      await screen.findByRole('button', { name: 'Actions for ABC Construction' }),
    );
    await userEvent.click(screen.getByRole('menuitem', { name: 'Deactivate' }));
    const dialog = screen.getByRole('dialog', { name: 'Deactivate ABC Construction?' });
    await userEvent.click(within(dialog).getByRole('button', { name: 'Deactivate' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(patches).toEqual([{ partnerId: '11', status: 'inactive' }]);
    await waitFor(() => expect(asked.partners).toBe(2));
  });

  test('an inactive partner offers Activate; without partners.manage only View Details', async () => {
    answer();
    const { unmount } = open();
    await userEvent.click(await screen.findByRole('button', { name: 'Actions for Zenith Steel' }));
    expect(screen.getByRole('menuitem', { name: 'Activate' })).toBeVisible();
    expect(screen.queryByRole('menuitem', { name: 'Deactivate' })).not.toBeInTheDocument();
    unmount();

    answer();
    open({ permissions: ['projects.view'] });
    await userEvent.click(await screen.findByRole('button', { name: 'Actions for Zenith Steel' }));
    expect(screen.getAllByRole('menuitem').map((item) => item.textContent)).toEqual([
      'View Details',
    ]);
  });

  test('no partner: the empty state with "Add Organization"', async () => {
    answer({ partners: [] });
    open();
    const card = await findCard('Organizations');
    expect(
      await within(card).findByRole('heading', { name: 'No Organizations Added' }),
    ).toBeVisible();
    expect(within(card).getByRole('button', { name: 'Add Organization' })).toBeVisible();
    expect(within(card).getByRole('button', { name: '+ Add Organization' })).toBeVisible();
  });

  test('a list that cannot load shows "Try again", which loads it again', async () => {
    const asked = answer();
    server.use(
      http.get(apiUrl('/projects/:id/partners'), () => {
        asked.partners += 1;
        return errorResponse(ERROR_CODES.INTERNAL_ERROR);
      }),
    );
    open();
    const card = await findCard('Organizations');
    await userEvent.click(await within(card).findByRole('button', { name: 'Try again' }));
    expect(asked.partners).toBe(2);
  });
});

describe('Milestone table', () => {
  test('marker, countdown, actual date, status and the footer', async () => {
    answer();
    open();
    const card = await findCard('Milestone');
    const first = (await within(card).findByText('Foundation Completion')).closest('tr');
    expect(within(first).getByRole('img', { name: 'Critical path gate' })).toBeInTheDocument();
    expect(first).toHaveTextContent('GATE-01');
    expect(first).toHaveTextContent('30 Nov 2999');
    expect(within(first).getByText(/^in \d+ days$/)).toBeInTheDocument();
    expect(first).toHaveTextContent('—');
    expect(within(first).getByText('UPCOMING')).toHaveClass('bg-status-closed-soft');

    const second = within(card).getByText('Ground Floor Completion').closest('tr');
    expect(within(second).queryByRole('img')).not.toBeInTheDocument();
    expect(second).toHaveTextContent('20 Jan 2020');
    expect(within(second).getByText('COMPLETED')).toHaveClass('bg-success-soft');
    expect(within(second).queryByText(/ago$/)).not.toBeInTheDocument();

    expect(within(card).getByText('Showing 2 of 2 milestone checkpoints')).toBeVisible();
  });

  test('no milestone: the empty state with "Add Milestones", no footer', async () => {
    answer({ milestones: [] });
    open();
    const card = await findCard('Milestone');
    expect(await within(card).findByRole('heading', { name: 'No Milestone Added' })).toBeVisible();
    expect(within(card).getByRole('button', { name: 'Add Milestones' })).toBeVisible();
    expect(within(card).queryByText(/milestone checkpoints/)).not.toBeInTheDocument();
  });
});

test('without the permissions the edit and add buttons are hidden, also in the empty states', async () => {
  answer({ partners: [], milestones: [] });
  open({ permissions: ['projects.view'] });
  await screen.findByRole('heading', { name: 'No Organizations Added' });
  await screen.findByRole('heading', { name: 'No Milestone Added' });
  expect(screen.queryByRole('link', { name: 'Edit Project' })).not.toBeInTheDocument();
  for (const name of [/Add Organization/, /Add Milestone/]) {
    expect(screen.queryByRole('button', { name })).not.toBeInTheDocument();
  }
});

test('a project that cannot be opened shows "Project not found" and loads no list', async () => {
  const asked = answer();
  server.use(http.get(apiUrl('/projects/:id'), () => errorResponse(ERROR_CODES.NOT_FOUND)));
  open();
  expect(await screen.findByRole('heading', { name: 'Project not found' })).toBeVisible();
  expect(asked).toEqual({ partners: 0, milestones: 0 });
});

test('a table shows its loading state until its list arrives', async () => {
  answer();
  let release;
  const wait = new Promise((resolve) => {
    release = resolve;
  });
  server.use(
    http.get(apiUrl('/projects/:id/partners'), async () => {
      await wait;
      return HttpResponse.json({ success: true, data: PARTNERS, meta: { total: 2 } });
    }),
  );
  open();
  const card = await findCard('Organizations');
  expect(within(card).getByRole('status')).toHaveTextContent('Loading');
  release();
  expect(await within(card).findByRole('link', { name: 'ABC Construction' })).toBeVisible();
  expect(within(card).queryByRole('status')).not.toBeInTheDocument();
});
