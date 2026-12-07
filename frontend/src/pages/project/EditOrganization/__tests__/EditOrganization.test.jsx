import {
  authMessages,
  ERROR_CODES,
  partnerContactMessages as cm,
  partnerMessages as m,
} from '@construction/shared';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { Route, Routes } from 'react-router';
import { ProjectRoute } from '../../../../routes/ProjectRoute.jsx';
import { renderWithProviders } from '../../../../test/renderWithProviders.jsx';
import { apiUrl, errorResponse, server } from '../../../../test/server.js';
import { makeSession } from '../../../../test/session.js';
import { EditOrganization } from '../EditOrganization.jsx';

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
      phoneCountry: 'IN',
      phoneNumber: '98765 43210',
      designation: 'Consultant',
      projectRole: 'Project Manager',
      status: 'active',
      isPrimary: true,
    },
    {
      id: 2,
      contactId: 4,
      fullName: 'Amit Verma',
      email: 'amit@abc.test',
      phoneCountry: null,
      phoneNumber: null,
      designation: 'Site Engineer',
      projectRole: null,
      status: 'active',
      isPrimary: false,
    },
  ],
};

function answer({ partner = PARTNER, put } = {}) {
  const asked = { puts: [] };
  server.use(
    http.get(apiUrl('/projects/:id'), () => HttpResponse.json({ success: true, data: PROJECT })),
    http.get(apiUrl('/projects/:id/partners/:partnerId'), () =>
      HttpResponse.json({ success: true, data: partner }),
    ),
    http.put(apiUrl('/projects/:id/partners/:partnerId'), async ({ request }) => {
      const body = await request.json();
      asked.puts.push(body);
      if (put) return put(body);
      return HttpResponse.json({ success: true, data: { ...partner, ...body } });
    }),
  );
  return asked;
}

function open({ permissions = ['projects.view', 'partners.manage'] } = {}) {
  return renderWithProviders(
    <Routes>
      <Route path="/projects/:projectId" element={<ProjectRoute />}>
        <Route index element={<p>Project page</p>} />
        <Route path="organizations/:partnerId" element={<p>Organization page</p>} />
        <Route path="organizations/:partnerId/edit" element={<EditOrganization />} />
      </Route>
    </Routes>,
    {
      path: '/projects/7/organizations/11/edit',
      preloadedState: { auth: makeSession({ permissions }) },
    },
  );
}

const part = (name) => screen.getByRole('heading', { level: 3, name }).closest('section');
const save = () => userEvent.click(screen.getByRole('button', { name: 'Save Changes' }));

/** Pastes the text: typing letter by letter is slow on a loaded machine. */
async function replace(field, text) {
  await userEvent.clear(field);
  if (text) {
    await userEvent.click(field);
    await userEvent.paste(text);
  }
}

test('the form shows the current values, with the primary contact chosen', async () => {
  answer();
  open();
  expect(await screen.findByLabelText('Organization Name')).toHaveValue('ABC Construction');
  expect(screen.getByRole('heading', { level: 2, name: 'Edit Organization' })).toBeVisible();
  expect(screen.getByLabelText('Organization Type')).toHaveValue('contractor');
  expect(screen.getByLabelText('Organization Role')).toHaveValue('main_contractor');
  expect(screen.getByLabelText('Company Email')).toHaveValue('contact@abc.test');
  expect(screen.getByLabelText('City')).toHaveValue('Mumbai');
  expect(screen.getByLabelText('Company Registered Address')).toHaveValue('');
  const two = within(part('Primary Contact Details'));
  expect(two.getByLabelText('Primary Contact')).toHaveValue('3');
  expect(two.getByLabelText('Full Name')).toHaveValue('Rahul Sharma');
  expect(two.getByLabelText('Email Address')).toHaveValue('rahul@abc.test');
  expect(two.getByLabelText('Designation')).toHaveValue('Consultant');
  expect(two.queryByLabelText('Project Role')).not.toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Back' })).toHaveAttribute(
    'href',
    '/projects/7/organizations/11',
  );
});

test('a change is saved with the primary contact and Organization Detail opens', async () => {
  const asked = answer();
  open();
  await replace(await screen.findByLabelText('City'), 'Pune');
  await userEvent.selectOptions(screen.getByLabelText('Organization Role'), 'subcontractor');
  await save();
  expect(await screen.findByText('Organization page')).toBeVisible();
  expect(asked.puts).toEqual([
    {
      name: 'ABC Construction',
      type: 'contractor',
      partnerRole: 'subcontractor',
      email: 'contact@abc.test',
      phoneCountry: 'IN',
      phoneNumber: '7894561238',
      city: 'Pune',
      country: 'IN',
      // The shared schema sends an empty address as null and the phone without spaces.
      registeredAddress: null,
      primaryContactId: 3,
      primaryContact: {
        fullName: 'Rahul Sharma',
        email: 'rahul@abc.test',
        phoneCountry: 'IN',
        phoneNumber: '9876543210',
        designation: 'Consultant',
      },
    },
  ]);
});

test('choosing another primary contact fills in its details and saves its id', async () => {
  const asked = answer();
  open();
  await userEvent.selectOptions(await screen.findByLabelText('Primary Contact'), '4');
  const two = within(part('Primary Contact Details'));
  expect(two.getByLabelText('Full Name')).toHaveValue('Amit Verma');
  expect(two.getByLabelText('Email Address')).toHaveValue('amit@abc.test');
  expect(two.getByLabelText('Designation')).toHaveValue('Site Engineer');
  await save();
  await waitFor(() => expect(asked.puts).toHaveLength(1));
  expect(asked.puts[0]).toMatchObject({
    primaryContactId: 4,
    primaryContact: {
      fullName: 'Amit Verma',
      email: 'amit@abc.test',
      designation: 'Site Engineer',
    },
  });
});

test('emptied required fields show the shared messages and nothing is sent', async () => {
  const asked = answer();
  open();
  await replace(await screen.findByLabelText('Organization Name'), '');
  await replace(screen.getByLabelText('City'), '');
  await replace(within(part('Primary Contact Details')).getByLabelText('Email Address'), '');
  await save();
  expect(await screen.findByText(m.name.required)).toBeVisible();
  expect(screen.getByText(m.city.required)).toBeVisible();
  expect(screen.getByText(authMessages.email.required)).toBeVisible();
  expect(asked.puts).toHaveLength(0);
});

test('an API field error shows under its field', async () => {
  answer({
    put: () =>
      HttpResponse.json(
        {
          success: false,
          error: {
            code: ERROR_CODES.VALIDATION_ERROR.code,
            message: ERROR_CODES.VALIDATION_ERROR.message,
            fields: { 'primaryContact.email': [cm.emailTaken] },
          },
        },
        { status: ERROR_CODES.VALIDATION_ERROR.status },
      ),
  });
  open();
  await screen.findByLabelText('Organization Name');
  await save();
  const field = within(part('Primary Contact Details')).getByLabelText('Email Address');
  const message = await screen.findByText(cm.emailTaken);
  expect(field).toHaveAttribute('aria-describedby', expect.stringContaining(message.id));
});

test('a name already used offers the existing partner, here already on the project', async () => {
  answer({
    put: () =>
      HttpResponse.json(
        {
          success: false,
          error: {
            code: ERROR_CODES.VALIDATION_ERROR.code,
            message: ERROR_CODES.VALIDATION_ERROR.message,
            fields: { name: [m.name.taken] },
            details: { existingPartnerId: 12 },
          },
        },
        { status: ERROR_CODES.VALIDATION_ERROR.status },
      ),
  });
  server.use(
    http.get(apiUrl('/projects/:id/partners/available'), () =>
      HttpResponse.json({ success: true, data: [], meta: { total: 0 } }),
    ),
  );
  open();
  await replace(await screen.findByLabelText('Organization Name'), 'Zenith Steel');
  await save();
  expect(await screen.findByText(m.name.taken)).toBeVisible();
  await userEvent.click(screen.getByRole('button', { name: 'Choose the existing organization' }));
  expect(await screen.findByText(m.partnerId.alreadyOnProject)).toBeVisible();
});

test('without partners.manage the page says there is no access and loads nothing', async () => {
  answer();
  open({ permissions: ['projects.view'] });
  expect(await screen.findByRole('alert')).toHaveTextContent(ERROR_CODES.FORBIDDEN.message);
  expect(screen.queryByLabelText('Organization Name')).not.toBeInTheDocument();
});

test('an organization that cannot be found shows "Organization not found"', async () => {
  answer();
  server.use(
    http.get(apiUrl('/projects/:id/partners/:partnerId'), () =>
      errorResponse(ERROR_CODES.NOT_FOUND),
    ),
  );
  open();
  expect(await screen.findByRole('heading', { name: 'Organization not found' })).toBeVisible();
});
