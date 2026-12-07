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
import { OrganizationDetail } from '../OrganizationDetail.jsx';

const PROJECT = { id: 7, code: 'PRJ-007', name: 'ABC Residential Tower', status: 'planning' };
const RAHUL = {
  id: 1,
  contactId: 3,
  fullName: 'Rahul Sharma',
  email: 'rahul@abc.test',
  phoneCountry: 'IN',
  phoneNumber: '9876543210',
  designation: 'Consultant',
  projectRole: 'Project Manager',
  status: 'active',
  isPrimary: true,
};
const AMIT = {
  id: 2,
  contactId: 4,
  fullName: 'Amit Verma',
  email: 'amit@abc.test',
  phoneCountry: null,
  phoneNumber: null,
  designation: null,
  projectRole: 'Site Engineer',
  status: 'inactive',
  isPrimary: false,
};
const PARTNER = {
  partnerId: 11,
  code: 'PTR-001',
  name: 'ABC Construction',
  type: 'contractor',
  partnerRole: 'main_contractor',
  status: 'active',
  email: 'contact@abc.test',
  phoneCountry: null,
  phoneNumber: null,
  city: 'Mumbai',
  country: 'IN',
  registeredAddress: null,
  activeMemberCount: 1,
  primaryContact: { ...RAHUL, id: 3 },
  members: [RAHUL, AMIT],
};
const PRIYA = {
  id: 5,
  fullName: 'Priya Singh',
  email: 'priya@abc.test',
  designation: 'Supervisor',
};

/** Answers every call; asked counts the loads and keeps the bodies sent. */
function answer({ partner = PARTNER, contacts = [PRIYA], post, put } = {}) {
  const asked = { loads: 0, posts: [], puts: [], patches: [] };
  const created = (body) => ({ ...AMIT, id: 9, ...body });
  server.use(
    http.get(apiUrl('/projects/:id'), () => HttpResponse.json({ success: true, data: PROJECT })),
    http.get(apiUrl('/projects/:id/partners/:partnerId'), () => {
      asked.loads += 1;
      return HttpResponse.json({ success: true, data: partner });
    }),
    http.get(apiUrl('/projects/:id/partners/:partnerId/contacts/available'), () =>
      HttpResponse.json({ success: true, data: contacts }),
    ),
    http.post(apiUrl('/projects/:id/partners/:partnerId/members'), async ({ request }) => {
      const body = await request.json();
      asked.posts.push(body);
      if (post) return post(body);
      return HttpResponse.json({ success: true, data: created(body) }, { status: 201 });
    }),
    http.put(
      apiUrl('/projects/:id/partners/:partnerId/members/:memberId'),
      async ({ request, params }) => {
        const body = await request.json();
        asked.puts.push({ memberId: params.memberId, ...body });
        if (put) return put(body);
        return HttpResponse.json({ success: true, data: created(body) });
      },
    ),
    http.patch(
      apiUrl('/projects/:id/partners/:partnerId/members/:memberId/status'),
      async ({ request, params }) => {
        asked.patches.push({ memberId: params.memberId, ...(await request.json()) });
        return HttpResponse.json({ success: true, data: AMIT });
      },
    ),
  );
  return asked;
}

function open({ permissions = ['projects.view', 'partners.manage'] } = {}) {
  return renderWithProviders(
    <Routes>
      <Route path="/projects/:projectId" element={<ProjectRoute />}>
        <Route path="organizations/:partnerId" element={<OrganizationDetail />} />
      </Route>
    </Routes>,
    {
      path: '/projects/7/organizations/11',
      preloadedState: { auth: makeSession({ permissions }) },
    },
  );
}

async function openAddMember() {
  await userEvent.click(await screen.findByRole('button', { name: 'Add Member' }));
  const dialog = screen.getByRole('dialog', { name: 'Add Member' });
  await within(dialog).findByText('Existing contact');
  return dialog;
}

const confirmIn = (dialog, name) => userEvent.click(within(dialog).getByRole('button', { name }));

async function paste(field, text) {
  await userEvent.click(field);
  await userEvent.paste(text);
}

describe('Add Member', () => {
  test('an existing contact with a project role is added and the page loads again', async () => {
    const asked = answer();
    open();
    const dialog = await openAddMember();
    await userEvent.selectOptions(within(dialog).getByLabelText('Existing Contact'), '5');
    expect(within(dialog).getByRole('option', { name: 'Priya Singh · Supervisor' })).toBeTruthy();
    await paste(within(dialog).getByLabelText('Project Role'), 'Site Supervisor');
    await confirmIn(dialog, 'Add Member');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(asked.posts).toEqual([{ contactId: 5, projectRole: 'Site Supervisor' }]);
    expect(asked.loads).toBe(2);
  });

  test('a new contact is sent as contact, without contactId', async () => {
    const asked = answer();
    open();
    const dialog = await openAddMember();
    await userEvent.click(within(dialog).getByRole('radio', { name: 'New contact' }));
    expect(within(dialog).queryByLabelText('Existing Contact')).not.toBeInTheDocument();
    await paste(within(dialog).getByLabelText('Full Name'), 'Vikram Patel');
    await paste(within(dialog).getByLabelText('Email Address'), 'vikram@abc.test');
    await paste(within(dialog).getByLabelText('Project Role'), 'Engineer');
    await confirmIn(dialog, 'Add Member');
    await waitFor(() => expect(asked.posts).toHaveLength(1));
    expect(asked.posts[0]).toEqual({
      contact: {
        fullName: 'Vikram Patel',
        email: 'vikram@abc.test',
        phoneCountry: null,
        phoneNumber: null,
        designation: null,
      },
      projectRole: 'Engineer',
    });
  });

  test('empty fields show the shared messages; nothing is sent', async () => {
    const asked = answer();
    open();
    const dialog = await openAddMember();
    await confirmIn(dialog, 'Add Member');
    expect(await within(dialog).findByText(cm.contactId.invalid)).toBeVisible();
    expect(within(dialog).getByText(cm.projectRole.required)).toBeVisible();
    await userEvent.click(within(dialog).getByRole('radio', { name: 'New contact' }));
    await confirmIn(dialog, 'Add Member');
    expect(await within(dialog).findByText(cm.fullName.required)).toBeVisible();
    expect(within(dialog).getByText(authMessages.email.required)).toBeVisible();
    expect(asked.posts).toHaveLength(0);
  });

  test('with no contact left only a new person can be entered', async () => {
    answer({ contacts: [] });
    open();
    await userEvent.click(await screen.findByRole('button', { name: 'Add Member' }));
    const dialog = screen.getByRole('dialog', { name: 'Add Member' });
    expect(await within(dialog).findByLabelText('Full Name')).toBeVisible();
    expect(within(dialog).queryByRole('radio')).not.toBeInTheDocument();
    expect(within(dialog).getByText(/Enter a new person/)).toBeVisible();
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
              fields: { contactId: [cm.contactId.alreadyAssigned] },
            },
          },
          { status: ERROR_CODES.VALIDATION_ERROR.status },
        ),
    });
    open();
    const dialog = await openAddMember();
    await userEvent.selectOptions(within(dialog).getByLabelText('Existing Contact'), '5');
    await paste(within(dialog).getByLabelText('Project Role'), 'Engineer');
    await confirmIn(dialog, 'Add Member');
    expect(await within(dialog).findByText(cm.contactId.alreadyAssigned)).toBeVisible();
  });

  test('a 409 for an inactive organization stays in the dialog', async () => {
    answer({ post: () => errorResponse(ERROR_CODES.PROJECT_PARTNER_INACTIVE) });
    open();
    const dialog = await openAddMember();
    await userEvent.selectOptions(within(dialog).getByLabelText('Existing Contact'), '5');
    await paste(within(dialog).getByLabelText('Project Role'), 'Engineer');
    await confirmIn(dialog, 'Add Member');
    expect(await within(dialog).findByRole('alert')).toHaveTextContent(m.inactiveOnProject);
  });

  test('Add Member is hidden while the organization is inactive, and without the permission', async () => {
    answer({ partner: { ...PARTNER, status: 'inactive' } });
    const { unmount } = open();
    await screen.findByRole('button', { name: 'Activate' });
    expect(screen.queryByRole('button', { name: 'Add Member' })).not.toBeInTheDocument();
    unmount();

    answer();
    open({ permissions: ['projects.view'] });
    await screen.findByRole('heading', { level: 3, name: 'ABC Construction' });
    expect(screen.queryByRole('button', { name: 'Add Member' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Actions for/ })).not.toBeInTheDocument();
  });
});

describe('Edit Member and status', () => {
  test('Edit shows the member, says where the details change, and saves', async () => {
    const asked = answer();
    open();
    await userEvent.click(await screen.findByRole('button', { name: 'Actions for Rahul Sharma' }));
    await userEvent.click(screen.getByRole('menuitem', { name: 'Edit' }));
    const dialog = screen.getByRole('dialog', { name: 'Edit Member' });
    expect(dialog).toHaveTextContent('Contact details change on every project of ABC Construction');
    expect(within(dialog).getByLabelText('Full Name')).toHaveValue('Rahul Sharma');
    expect(within(dialog).getByLabelText('Project Role')).toHaveValue('Project Manager');
    await userEvent.clear(within(dialog).getByLabelText('Project Role'));
    await paste(within(dialog).getByLabelText('Project Role'), 'Director');
    await confirmIn(dialog, 'Save Changes');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(asked.puts).toEqual([
      {
        memberId: '1',
        contact: {
          fullName: 'Rahul Sharma',
          email: 'rahul@abc.test',
          phoneCountry: 'IN',
          phoneNumber: '9876543210',
          designation: 'Consultant',
        },
        projectRole: 'Director',
      },
    ]);
    expect(asked.loads).toBe(2);
  });

  test('Edit with an emptied project role shows the shared message', async () => {
    const asked = answer();
    open();
    await userEvent.click(await screen.findByRole('button', { name: 'Actions for Rahul Sharma' }));
    await userEvent.click(screen.getByRole('menuitem', { name: 'Edit' }));
    const dialog = screen.getByRole('dialog', { name: 'Edit Member' });
    await userEvent.clear(within(dialog).getByLabelText('Project Role'));
    await confirmIn(dialog, 'Save Changes');
    expect(await within(dialog).findByText(cm.projectRole.required)).toBeVisible();
    expect(asked.puts).toHaveLength(0);
  });

  test('an active member offers Deactivate, an inactive one Activate, which saves', async () => {
    const asked = answer();
    open();
    await userEvent.click(await screen.findByRole('button', { name: 'Actions for Rahul Sharma' }));
    expect(screen.getByRole('menuitem', { name: 'Deactivate' })).toBeVisible();
    await userEvent.keyboard('{Escape}');
    await userEvent.click(screen.getByRole('button', { name: 'Actions for Amit Verma' }));
    await userEvent.click(screen.getByRole('menuitem', { name: 'Activate' }));
    const dialog = screen.getByRole('dialog', { name: 'Activate Amit Verma?' });
    await confirmIn(dialog, 'Activate');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(asked.patches).toEqual([{ memberId: '2', status: 'active' }]);
    expect(asked.loads).toBe(2);
  });
});
