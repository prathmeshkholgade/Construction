import { ERROR_CODES } from '@construction/shared';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { Route, Routes } from 'react-router';
import { ProjectRoute } from '../../../../routes/ProjectRoute.jsx';
import { renderWithProviders } from '../../../../test/renderWithProviders.jsx';
import { apiUrl, errorResponse, server } from '../../../../test/server.js';
import { makeSession } from '../../../../test/session.js';
import { OrganizationDetail } from '../OrganizationDetail.jsx';

const PROJECT = { id: 7, code: 'PRJ-007', name: 'ABC Residential Tower', status: 'planning' };
const PARTNER = {
  partnerId: 11,
  code: 'PTR-001',
  name: 'ABC Construction',
  type: 'contractor',
  partnerRole: 'main_contractor',
  status: 'active',
  email: 'contact@abc.test',
  phoneCountry: 'IN',
  phoneNumber: '7894561238',
  city: 'Mumbai',
  country: 'IN',
  registeredAddress: null,
  activeMemberCount: 2,
  primaryContact: {
    id: 3,
    fullName: 'Rahul Sharma',
    email: 'rahul@abc.test',
    phoneCountry: 'IN',
    phoneNumber: '98765 43210',
    designation: 'Consultant',
    projectRole: 'Project Manager',
  },
  members: [
    {
      id: 1,
      contactId: 3,
      fullName: 'Rahul Sharma',
      email: 'rahul@abc.test',
      projectRole: 'Project Manager',
      status: 'active',
      isPrimary: true,
    },
    {
      id: 2,
      contactId: 4,
      fullName: 'Amit Verma',
      email: 'amit@abc.test',
      projectRole: null,
      status: 'active',
      isPrimary: false,
    },
    {
      id: 3,
      contactId: 5,
      fullName: 'Zoya Khan',
      email: 'zoya@abc.test',
      projectRole: 'Site Engineer',
      status: 'inactive',
      isPrimary: false,
    },
  ],
};

function answer({ partner = PARTNER, patch } = {}) {
  const asked = { loads: 0, patches: [] };
  let current = partner;
  server.use(
    http.get(apiUrl('/projects/:id'), () => HttpResponse.json({ success: true, data: PROJECT })),
    http.get(apiUrl('/projects/:id/partners/:partnerId'), () => {
      asked.loads += 1;
      return HttpResponse.json({ success: true, data: current });
    }),
    http.patch(apiUrl('/projects/:id/partners/:partnerId/status'), async ({ request }) => {
      const body = await request.json();
      asked.patches.push(body);
      if (patch) return patch(body);
      current = { ...current, status: body.status };
      return HttpResponse.json({ success: true, data: { partnerId: 11, status: body.status } });
    }),
  );
  return asked;
}

function open({
  permissions = ['projects.view', 'partners.manage'],
  path = '/projects/7/organizations/11',
} = {}) {
  return renderWithProviders(
    <Routes>
      <Route path="/projects/:projectId" element={<ProjectRoute />}>
        <Route index element={<p>Project page</p>} />
        <Route path="organizations/:partnerId" element={<OrganizationDetail />} />
        <Route path="organizations/:partnerId/edit" element={<p>Edit page</p>} />
      </Route>
    </Routes>,
    { path, preloadedState: { auth: makeSession({ permissions }) } },
  );
}

const info = async () =>
  (await screen.findByRole('heading', { level: 3, name: 'Organization Information' })).closest(
    'section',
  );
const valueOf = (card, label) => within(card).getByText(label).nextElementSibling;

test('header: name, Active, "<type> · <role>", Edit Organization and Deactivate', async () => {
  answer();
  open();
  expect(
    await screen.findByRole('heading', { level: 2, name: 'Organization Detail' }),
  ).toBeVisible();
  const name = await screen.findByRole('heading', { level: 3, name: 'ABC Construction' });
  expect(within(name.parentElement).getByText('Active')).toHaveClass('bg-control-soft');
  expect(screen.getByText('Contractor · Main Contractor')).toBeVisible();
  expect(screen.getByRole('link', { name: 'Edit Organization' })).toHaveAttribute(
    'href',
    '/projects/7/organizations/11/edit',
  );
  expect(screen.getByRole('button', { name: 'Deactivate' })).toBeVisible();
  expect(screen.getByRole('link', { name: 'Back to project' })).toHaveAttribute(
    'href',
    '/projects/7',
  );
});

test('Organization Information shows the agreed values (design answer 8)', async () => {
  answer();
  open();
  const card = await info();
  expect(valueOf(card, 'Organization Name')).toHaveTextContent('ABC Construction');
  expect(valueOf(card, 'Organization Type')).toHaveTextContent('Contractor');
  expect(valueOf(card, 'Organization Role')).toHaveTextContent('Main Contractor');
  expect(within(card).getByRole('link', { name: 'contact@abc.test' })).toHaveAttribute(
    'href',
    'mailto:contact@abc.test',
  );
  expect(valueOf(card, 'Company Contact No.')).toHaveTextContent('+91 7894561238');
  expect(valueOf(card, 'Address')).toHaveTextContent('Mumbai, India');
  expect(valueOf(card, 'Primary Contact')).toHaveTextContent('Rahul Sharma (Project Manager)');
  expect(valueOf(card, 'Phone')).toHaveTextContent('+91 98765 43210');
  expect(valueOf(card, 'Designation')).toHaveTextContent('Consultant');
  // Only active members are counted.
  expect(valueOf(card, 'Assigned Personnel')).toHaveTextContent('2 Allocated Members');
});

test('the address starts with the registered address; empty values read "—"', async () => {
  answer({
    partner: {
      ...PARTNER,
      registeredAddress: 'Plot 4, MIDC',
      phoneNumber: null,
      primaryContact: { ...PARTNER.primaryContact, projectRole: null, designation: null },
    },
  });
  open();
  const card = await info();
  expect(valueOf(card, 'Address')).toHaveTextContent('Plot 4, MIDC, Mumbai, India');
  expect(valueOf(card, 'Company Contact No.')).toHaveTextContent('—');
  expect(valueOf(card, 'Primary Contact')).toHaveTextContent(/^Rahul Sharma$/);
  expect(valueOf(card, 'Designation')).toHaveTextContent('—');
});

test('Project Members: the primary first with its star, role, "No access", status', async () => {
  answer();
  open();
  const table = (await screen.findByRole('heading', { level: 3, name: 'Project Members' })).closest(
    'section',
  );
  const rows = within(table).getAllByRole('row').slice(1);
  expect(rows).toHaveLength(3);
  expect(within(rows[0]).getByRole('img', { name: 'Primary contact' })).toBeInTheDocument();
  expect(rows[0]).toHaveTextContent('Project Manager');
  expect(rows[0]).toHaveTextContent('No access');
  expect(rows[0]).toHaveTextContent('Active');
  expect(within(rows[1]).queryByRole('img', { name: 'Primary contact' })).not.toBeInTheDocument();
  expect(rows[1]).toHaveTextContent('—');
  expect(within(rows[2]).getByText('Inactive')).toHaveClass('bg-status-closed-soft');
});

test('Deactivate asks first, saves "inactive" and switches the badge and the button', async () => {
  const asked = answer();
  open();
  await userEvent.click(await screen.findByRole('button', { name: 'Deactivate' }));
  const dialog = screen.getByRole('dialog', { name: 'Deactivate ABC Construction?' });
  expect(dialog).toHaveTextContent('on this project only');
  await userEvent.click(within(dialog).getByRole('button', { name: 'Deactivate' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  expect(asked.patches).toEqual([{ status: 'inactive' }]);
  const name = screen.getByRole('heading', { level: 3, name: 'ABC Construction' });
  expect(within(name.parentElement).getByText('Inactive')).toBeVisible();
  expect(screen.getByRole('button', { name: 'Activate' })).toBeVisible();
});

test('an inactive organization shows Inactive and Activate, which saves "active"', async () => {
  const asked = answer({ partner: { ...PARTNER, status: 'inactive' } });
  open();
  await userEvent.click(await screen.findByRole('button', { name: 'Activate' }));
  const dialog = screen.getByRole('dialog', { name: 'Activate ABC Construction?' });
  await userEvent.click(within(dialog).getByRole('button', { name: 'Activate' }));
  await waitFor(() => expect(asked.patches).toEqual([{ status: 'active' }]));
  expect(await screen.findByRole('button', { name: 'Deactivate' })).toBeVisible();
});

test('Cancel saves nothing; an API error stays in the dialog', async () => {
  const asked = answer({ patch: () => errorResponse(ERROR_CODES.FORBIDDEN) });
  open();
  await userEvent.click(await screen.findByRole('button', { name: 'Deactivate' }));
  await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
  expect(asked.patches).toHaveLength(0);
  await userEvent.click(screen.getByRole('button', { name: 'Deactivate' }));
  const dialog = screen.getByRole('dialog');
  await userEvent.click(within(dialog).getByRole('button', { name: 'Deactivate' }));
  expect(await within(dialog).findByRole('alert')).toHaveTextContent(ERROR_CODES.FORBIDDEN.message);
});

test('without partners.manage the buttons are hidden', async () => {
  answer();
  open({ permissions: ['projects.view'] });
  await screen.findByRole('heading', { level: 3, name: 'ABC Construction' });
  expect(screen.queryByRole('link', { name: 'Edit Organization' })).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Deactivate' })).not.toBeInTheDocument();
});

test('an organization that cannot be found shows "Back to project"', async () => {
  answer();
  server.use(
    http.get(apiUrl('/projects/:id/partners/:partnerId'), () =>
      errorResponse(ERROR_CODES.NOT_FOUND),
    ),
  );
  open();
  expect(await screen.findByRole('heading', { name: 'Organization not found' })).toBeVisible();
  // The back arrow of the title and the button under the message both go to the project.
  const links = screen.getAllByRole('link', { name: 'Back to project' });
  expect(links).toHaveLength(2);
  for (const link of links) expect(link).toHaveAttribute('href', '/projects/7');
});

test('a partner that cannot load shows "Try again", which loads it again', async () => {
  const asked = answer();
  let fail = true;
  server.use(
    http.get(apiUrl('/projects/:id/partners/:partnerId'), () => {
      asked.loads += 1;
      if (fail) return errorResponse(ERROR_CODES.INTERNAL_ERROR);
      return HttpResponse.json({ success: true, data: PARTNER });
    }),
  );
  open();
  const retry = await screen.findByRole('button', { name: 'Try again' });
  fail = false;
  await userEvent.click(retry);
  expect(await screen.findByRole('heading', { level: 3, name: 'ABC Construction' })).toBeVisible();
  expect(asked.loads).toBe(2);
});
