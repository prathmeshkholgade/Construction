import {
  authMessages as am,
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
import { AddOrganization } from '../AddOrganization.jsx';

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

/** create(body) answers the save; available is the choose dialog's list. */
function answer({ create, available = [] } = {}) {
  const asked = { created: [], added: [] };
  server.use(
    http.get(apiUrl('/projects/:id'), () => HttpResponse.json({ success: true, data: PROJECT })),
    http.post(apiUrl('/projects/:id/partners/new'), async ({ request }) => {
      const body = await request.json();
      asked.created.push(body);
      if (create) return create(body);
      return HttpResponse.json({ success: true, data: { partnerId: 30 } }, { status: 201 });
    }),
    http.get(apiUrl('/projects/:id/partners/available'), () =>
      HttpResponse.json({ success: true, data: available, meta: { total: available.length } }),
    ),
    http.post(apiUrl('/projects/:id/partners'), async ({ request }) => {
      asked.added.push(await request.json());
      return HttpResponse.json({ success: true, data: { partnerId: 12 } }, { status: 201 });
    }),
  );
  return asked;
}

function open({ permissions = ['projects.view', 'partners.manage'] } = {}) {
  return renderWithProviders(
    <Routes>
      <Route path="/projects/:projectId" element={<ProjectRoute />}>
        <Route index element={<p>Project page</p>} />
        <Route path="organizations/new" element={<AddOrganization />} />
      </Route>
    </Routes>,
    {
      path: '/projects/7/organizations/new',
      preloadedState: { auth: makeSession({ permissions }) },
    },
  );
}

const part = (name) => screen.getByRole('heading', { level: 3, name }).closest('section');
const submit = () => userEvent.click(screen.getByRole('button', { name: 'Add Organization' }));

/** Pastes the text: typing letter by letter makes the long form too slow on a loaded machine. */
async function fill(field, text) {
  await userEvent.click(field);
  await userEvent.paste(text);
}

async function fillRequired() {
  await fill(await screen.findByLabelText('Organization Name'), 'Apex Infra');
  await userEvent.selectOptions(screen.getByLabelText('Organization Type'), 'contractor');
  await userEvent.selectOptions(screen.getByLabelText('Organization Role'), 'main_contractor');
  const one = within(part('Organization Information'));
  await fill(one.getByLabelText('Company Email'), 'contact@apex.test');
  await fill(one.getByLabelText('City'), 'Bhopal');
  const two = within(part('Primary Contact Details'));
  await fill(two.getByLabelText('Full Name'), 'Rajesh Kumar');
  await fill(two.getByLabelText('Email Address'), 'rajesh@apex.test');
}

test('the two parts of Figma, the note, and India as the default country', async () => {
  answer();
  open();
  expect(await screen.findByRole('heading', { level: 2, name: 'Add Organization' })).toBeVisible();
  expect(part('Organization Information')).toHaveTextContent('Part 01');
  expect(part('Primary Contact Details')).toHaveTextContent('Part 02');
  expect(screen.getByRole('note')).toHaveTextContent('Primary contacts are registered');
  expect(screen.getByLabelText('Country')).toHaveValue('IN');
  expect(screen.getByLabelText('Project Role')).toHaveValue('');
});

test('saving sends the partner and its primary contact, then opens the project page', async () => {
  const asked = answer();
  open();
  await fillRequired();
  await fill(screen.getByLabelText('Designation'), 'Director');
  await fill(screen.getByLabelText('Project Role'), 'Site Lead');
  await submit();
  expect(await screen.findByText('Project page')).toBeVisible();
  expect(asked.created).toHaveLength(1);
  expect(asked.created[0]).toMatchObject({
    name: 'Apex Infra',
    type: 'contractor',
    partnerRole: 'main_contractor',
    email: 'contact@apex.test',
    city: 'Bhopal',
    country: 'IN',
    primaryContact: {
      fullName: 'Rajesh Kumar',
      email: 'rajesh@apex.test',
      designation: 'Director',
      projectRole: 'Site Lead',
    },
  });
});

test('an empty form shows the shared message under each required field', async () => {
  const asked = answer();
  open();
  await screen.findByLabelText('Organization Name');
  await submit();
  expect(await screen.findByText(m.name.required)).toBeVisible();
  expect(screen.getByText(m.type.invalid)).toBeVisible();
  expect(screen.getByText(m.partnerRole.invalid)).toBeVisible();
  expect(screen.getByText(m.city.required)).toBeVisible();
  expect(screen.getByText(cm.fullName.required)).toBeVisible();
  expect(screen.getAllByText(am.email.required)).toHaveLength(2);
  expect(asked.created).toHaveLength(0);
});

test('an API field error of the contact is shown under that field', async () => {
  answer({
    create: () =>
      errorResponse(ERROR_CODES.VALIDATION_ERROR, {
        'primaryContact.email': [cm.emailTaken],
      }),
  });
  open();
  await fillRequired();
  await submit();
  const message = await screen.findByText(cm.emailTaken);
  expect(within(part('Primary Contact Details')).getByLabelText('Email Address')).toHaveAttribute(
    'aria-describedby',
    message.id,
  );
});

test('Save is disabled while sending and a double click saves once', async () => {
  let release;
  const wait = new Promise((resolve) => {
    release = resolve;
  });
  const asked = answer({
    create: async () => {
      await wait;
      return HttpResponse.json({ success: true, data: { partnerId: 30 } }, { status: 201 });
    },
  });
  open();
  await fillRequired();
  const button = screen.getByRole('button', { name: 'Add Organization' });
  await userEvent.dblClick(button);
  await waitFor(() => expect(button).toBeDisabled());
  release();
  expect(await screen.findByText('Project page')).toBeVisible();
  expect(asked.created).toHaveLength(1);
});

describe('a name already used', () => {
  function answerTaken(available) {
    const asked = answer({
      available,
      create: () =>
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
    return asked;
  }

  test('offers the existing partner, chosen in the dialog, and adding it opens the project', async () => {
    const asked = answerTaken([
      { id: 12, code: 'PTR-002', name: 'Apex Infra', type: 'contractor' },
    ]);
    open();
    await fillRequired();
    await submit();
    expect(await screen.findByText(m.name.taken)).toBeVisible();
    await userEvent.click(screen.getByRole('button', { name: 'Choose the existing organization' }));
    const dialog = await screen.findByRole('dialog', { name: 'Add Organization' });
    expect(within(dialog).getByRole('searchbox')).toHaveValue('Apex Infra');
    expect(await within(dialog).findByRole('radio', { name: /Apex Infra/ })).toBeChecked();
    await userEvent.selectOptions(within(dialog).getByLabelText('Organization Role'), 'supplier');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Add Organization' }));
    expect(await screen.findByText('Project page')).toBeVisible();
    expect(asked.added).toEqual([{ partnerId: 12, partnerRole: 'supplier', projectRole: null }]);
  });

  test('says when the existing partner is already on this project', async () => {
    answerTaken([]);
    open();
    await fillRequired();
    await submit();
    await userEvent.click(
      await screen.findByRole('button', { name: 'Choose the existing organization' }),
    );
    expect(await screen.findByText(m.partnerId.alreadyOnProject)).toBeVisible();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});

test('without partners.manage the page says there is no access and shows no form', async () => {
  answer();
  open({ permissions: ['projects.view'] });
  expect(await screen.findByRole('alert')).toHaveTextContent(ERROR_CODES.FORBIDDEN.message);
  expect(screen.queryByLabelText('Organization Name')).not.toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Back' })).toHaveAttribute('href', '/projects/7');
});
