import { ERROR_CODES, PERMISSIONS, projectMessages as pm } from '@construction/shared';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { AppRoutes } from '../../../../routes/AppRoutes.jsx';
import { renderWithProviders } from '../../../../test/renderWithProviders.jsx';
import { apiUrl, errorResponse, server } from '../../../../test/server.js';
import { makeSession } from '../../../../test/session.js';

const CREATE = [PERMISSIONS.projectsView, PERMISSIONS.projectsCreate];
const created = (body) =>
  HttpResponse.json(
    {
      success: true,
      data: {
        id: 41,
        code: 'PRJ-001',
        currency: 'INR',
        status: 'planning',
        progressPercent: 0,
        ...body,
      },
    },
    { status: 201 },
  );
function answerCreate(respond = created) {
  const sent = { bodies: [] };
  server.use(
    http.post(apiUrl('/projects'), async ({ request }) => {
      const body = await request.json();
      sent.bodies.push(body);
      return respond(body);
    }),
  );
  return sent;
}
const open = (permissions = CREATE) =>
  renderWithProviders(<AppRoutes />, {
    path: '/projects/new',
    preloadedState: { auth: makeSession({ permissions }) },
  });
const textbox = (name) => screen.getByRole('textbox', { name });
const submit = () => userEvent.click(screen.getByRole('button', { name: 'Create' }));
async function fill(input, value) {
  await userEvent.click(input);
  await userEvent.paste(value);
}
/** Date inputs take the value directly: typing into them depends on the browser. */
const setDate = (label, value) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
async function fillIn(changes = {}) {
  const values = {
    name: 'ABC Residential Tower',
    location: 'Bhopal, Madhya Pradesh',
    value: '250000000.50',
    startDate: '2026-10-01',
    expectedCompletionDate: '2028-09-30',
    ...changes,
  };
  if (values.name) await fill(textbox(/^Project Name/), values.name);
  await userEvent.selectOptions(
    screen.getByRole('combobox', { name: /^Project Type/ }),
    'residential',
  );
  if (values.location) await fill(textbox(/^Location/), values.location);
  if (values.value) await fill(textbox(/^Project Value/), values.value);
  setDate(/^Start Date/, values.startDate);
  setDate(/^Expected Completion/, values.expectedCompletionDate);
}

test('the empty form, with the counter at "0 / 500 characters"', () => {
  open();
  expect(screen.getByRole('heading', { name: 'Create Project' })).toBeInTheDocument();
  expect(screen.getByText('0 / 500 characters')).toBeInTheDocument();
  expect(screen.getByText('(Optional)')).toBeInTheDocument();
});

test('creating sends the fields and opens the dashboard of the new project', async () => {
  const sent = answerCreate();
  open();
  await fillIn();
  await fill(screen.getByRole('textbox', { name: /^Description/ }), 'Two towers');
  expect(screen.getByText('10 / 500 characters')).toBeInTheDocument();
  await submit();
  expect(
    await screen.findByRole('heading', { level: 1, name: 'Example Project' }),
  ).toBeInTheDocument();
  expect(sent.bodies).toHaveLength(1);
  expect(sent.bodies[0]).toMatchObject({
    name: 'ABC Residential Tower',
    type: 'residential',
    location: 'Bhopal, Madhya Pradesh',
    startDate: '2026-10-01',
    expectedCompletionDate: '2028-09-30',
    description: 'Two towers',
  });
  expect(Number(sent.bodies[0].value)).toBe(250000000.5);
  expect(sent.bodies[0]).not.toHaveProperty('organizationId');
});

test('a double click sends one request', async () => {
  const sent = answerCreate();
  open();
  await fillIn();
  await userEvent.dblClick(screen.getByRole('button', { name: 'Create' }));
  await screen.findByRole('heading', { level: 1, name: 'Example Project' });
  expect(sent.bodies).toHaveLength(1);
});

test('"Back" goes to the list', async () => {
  open();
  await userEvent.click(screen.getByRole('link', { name: 'Back' }));
  expect(screen.getByRole('heading', { name: 'Projects' })).toBeInTheDocument();
});

describe('validation: the shared messages under the field', () => {
  test.each([
    [/^Project Name/, { name: '' }, pm.name.required],
    [/^Project Name/, { name: 'a'.repeat(151) }, pm.name.max],
    [/^Location/, { location: '' }, pm.location.required],
    [/^Location/, { location: 'a'.repeat(256) }, pm.location.max],
    [/^Project Value/, { value: '' }, pm.value.required],
    [/^Project Value/, { value: 'abc' }, pm.value.required],
    [/^Project Value/, { value: '0' }, pm.value.positive],
    [/^Project Value/, { value: '1.234' }, pm.value.decimals],
    [/^Project Value/, { value: '10000000000000' }, pm.value.max],
    [/^Start Date/, { startDate: '' }, pm.startDate.invalid],
    [/^Expected Completion/, { expectedCompletionDate: '' }, pm.expectedCompletionDate.invalid],
    [
      /^Expected Completion/,
      { startDate: '2026-10-01', expectedCompletionDate: '2026-09-30' },
      pm.expectedCompletionDate.beforeStart,
    ],
  ])('%s with %j', async (label, changes, message) => {
    const sent = answerCreate();
    open();
    await fillIn(changes);
    await submit();
    await waitFor(() => expect(screen.getByLabelText(label)).toHaveAccessibleDescription(message));
    expect(screen.getByText(message)).toBeInTheDocument();
    expect(sent.bodies).toHaveLength(0);
  });

  test('a missing type shows its message', async () => {
    open();
    await submit();
    expect(screen.getByRole('combobox', { name: /^Project Type/ })).toHaveAccessibleDescription(
      pm.type.invalid,
    );
  });

  test('a description over 500 characters', async () => {
    const sent = answerCreate();
    open();
    await fillIn();
    await fill(screen.getByRole('textbox', { name: /^Description/ }), 'a'.repeat(501));
    expect(screen.getByText('501 / 500 characters')).toBeInTheDocument();
    await submit();
    expect(await screen.findByText(pm.description.max)).toBeInTheDocument();
    expect(sent.bodies).toHaveLength(0);
  });

  test('a message of the API goes under its field', async () => {
    answerCreate(() =>
      errorResponse(ERROR_CODES.VALIDATION_ERROR, { location: [pm.location.max] }),
    );
    open();
    await fillIn();
    await submit();
    await waitFor(() => expect(textbox(/^Location/)).toHaveAccessibleDescription(pm.location.max));
  });
});

test('a FORBIDDEN answer is shown above the form', async () => {
  answerCreate(() => errorResponse(ERROR_CODES.FORBIDDEN));
  open();
  await fillIn();
  await submit();
  expect(await screen.findByRole('alert')).toHaveTextContent(ERROR_CODES.FORBIDDEN.message);
});

test('without projects.create the page shows the FORBIDDEN message and no form', async () => {
  open([PERMISSIONS.projectsView]);
  expect(screen.getByRole('alert')).toHaveTextContent(ERROR_CODES.FORBIDDEN.message);
  expect(screen.queryByRole('button', { name: 'Create' })).not.toBeInTheDocument();
  await userEvent.click(screen.getByRole('link', { name: 'Back' }));
  expect(screen.getByRole('heading', { name: 'Projects' })).toBeInTheDocument();
});
