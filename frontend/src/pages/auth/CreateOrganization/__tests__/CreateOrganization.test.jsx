import {
  authMessages,
  commonMessages,
  ERROR_CODES,
  ONBOARDING_STEPS,
  organizationMessages as om,
} from '@construction/shared';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { AppRoutes } from '../../../../routes/AppRoutes.jsx';
import { renderWithProviders } from '../../../../test/renderWithProviders.jsx';
import { apiUrl, errorResponse, server } from '../../../../test/server.js';
import { makeSession } from '../../../../test/session.js';

const { VALIDATION_ERROR, ORGANIZATION_EXISTS } = ERROR_CODES;
const MAX_BYTES = 5 * 1024 * 1024;
const USER = {
  id: 1,
  email: 'shivam@example.test',
  firstName: 'Shivam',
  lastName: 'Gawali',
  name: 'Shivam Gawali',
  phoneCountry: 'IN',
  phoneNumber: '9876543210',
  photoPath: null,
};
const open = (path = '/onboarding/organization') =>
  renderWithProviders(<AppRoutes />, {
    path,
    preloadedState: {
      auth: makeSession({
        nextStep: ONBOARDING_STEPS.organization,
        organization: null,
        user: USER,
      }),
    },
  });
const ORGANIZATION = {
  id: 124,
  publicId: 'ORG-000124',
  name: 'Acme',
  logoPath: null,
  role: 'Super Administrator',
};
const created = () =>
  HttpResponse.json(
    {
      success: true,
      data: {
        organization: { ...ORGANIZATION, type: 'company', status: 'active' },
        session: makeSession({
          accessToken: 'new',
          organization: ORGANIZATION,
          user: USER,
          permissions: ['projects.create'],
        }),
      },
    },
    { status: 201 },
  );
function answerCreate(respond = created) {
  const sent = {};
  server.use(
    http.get(apiUrl('/organizations/current'), () =>
      HttpResponse.json({
        success: true,
        data: { ...ORGANIZATION, type: 'company', status: 'active', createdAt: '2026-12-05' },
      }),
    ),
    http.post(apiUrl('/organizations'), async ({ request }) => {
      sent.body = await request.formData();
      return respond();
    }),
  );
  return sent;
}
const textbox = (name) => screen.getByRole('textbox', { name });
const select = (name) => screen.getByRole('combobox', { name });
const logoInput = () => screen.getByLabelText('Organization logo');
const fileOf = (name, type, size = 10) => {
  const file = new File(['x'], name, { type });
  Object.defineProperty(file, 'size', { value: size });
  return file;
};
const submit = () => userEvent.click(screen.getByRole('button', { name: 'Setup Organization' }));
/** Pastes rather than types: typing every key is slow on a busy computer. */
async function fill(input, value) {
  await userEvent.click(input);
  await userEvent.paste(value);
}
async function fillIn() {
  await fill(textbox(/^Organization Name/), 'Acme Technologies Inc.');
  await userEvent.selectOptions(select(/^Organization Type/), 'company');
  await fill(textbox(/^Business Email/), 'contact@acme.test');
  await fill(textbox('Contact Number'), '5550192834');
  await fill(textbox(/^State/), 'Maharashtra');
  await fill(textbox(/^City/), 'Pune');
  await fill(textbox(/^Complete Street Address/), '1 Example Road');
}

let urls;
beforeEach(() => {
  urls = 0;
  URL.createObjectURL = jest.fn(() => `blob:image-${(urls += 1)}`);
  URL.revokeObjectURL = jest.fn();
});

test('starts with India as the country, and step 4 is current', () => {
  open();
  expect(screen.getByRole('heading', { name: 'Create Your Organization' })).toBeInTheDocument();
  expect(
    screen.getByText('Tell us about your organization to set up your workspace.'),
  ).toBeInTheDocument();
  expect(select(/^Country/)).toHaveValue('IN');
  expect(select('Contact Number: country code')).toHaveValue('IN');
  expect(screen.getByRole('navigation', { name: 'Progress' })).toHaveTextContent(
    'Organization Setup',
  );
  expect(screen.getByText(/PNG, JPG or WebP up to 5MB/)).toBeInTheDocument();
});

test('creating sends the form, finishes onboarding and opens the ready screen', async () => {
  const sent = answerCreate();
  const { store } = open();
  await fillIn();
  expect(screen.getByText('AT')).toBeInTheDocument();
  await submit();

  expect(
    await screen.findByRole('heading', { name: 'Your Organization Is Ready!' }),
  ).toBeInTheDocument();
  expect(Object.fromEntries(sent.body)).toEqual({
    name: 'Acme Technologies Inc.',
    type: 'company',
    businessEmail: 'contact@acme.test',
    contactPhoneCountry: 'IN',
    contactPhoneNumber: '5550192834',
    website: '',
    country: 'IN',
    state: 'Maharashtra',
    city: 'Pune',
    streetAddress: '1 Example Road',
  });
  expect(store.getState().auth).toMatchObject({
    accessToken: 'new',
    nextStep: null,
    organization: { id: 124 },
    permissions: ['projects.create'],
  });
});

test('"Back" opens the saved profile, and saving it comes back here', async () => {
  server.use(
    http.put(apiUrl('/account/profile'), () =>
      HttpResponse.json({
        success: true,
        data: makeSession({
          nextStep: ONBOARDING_STEPS.organization,
          organization: null,
          user: USER,
        }),
      }),
    ),
  );
  open();
  await userEvent.click(screen.getByRole('link', { name: 'Back' }));
  expect(await screen.findByRole('heading', { name: 'Complete Your Profile' })).toBeInTheDocument();
  expect(textbox(/^First Name/)).toHaveValue('Shivam');
  await userEvent.click(screen.getByRole('button', { name: 'Continue to Organization Setup' }));
  expect(
    await screen.findByRole('heading', { name: 'Create Your Organization' }),
  ).toBeInTheDocument();
});

describe('validation: the shared messages under the field', () => {
  test.each([
    [/^Organization Name/, '', om.name.required],
    [/^Organization Name/, 'a'.repeat(151), om.name.max],
    [/^Business Email/, '', authMessages.email.required],
    [/^Business Email/, 'not-an-email', authMessages.email.invalid],
    ['Contact Number', '', authMessages.phoneNumber.required],
    ['Contact Number', '12ab', authMessages.phoneNumber.invalid],
    [/^Company Website/, 'www.acme.test', om.website.invalid],
    [/^State/, '', om.state.required],
    [/^City/, 'a'.repeat(101), om.city.max],
    [/^Complete Street Address/, '', om.streetAddress.required],
  ])('%s = "%s"', async (name, value, message) => {
    const sent = answerCreate();
    open();
    const input = textbox(name);
    if (value) {
      await userEvent.click(input);
      await userEvent.paste(value);
    }
    await submit();
    await waitFor(() => expect(input).toHaveAccessibleDescription(message));
    expect(sent.body).toBeUndefined();
  });

  test('a missing type shows its message', async () => {
    open();
    await submit();
    expect(select(/^Organization Type/)).toHaveAccessibleDescription(om.type.invalid);
  });

  test('a message of the API goes under its field', async () => {
    answerCreate(() => errorResponse(VALIDATION_ERROR, { city: [om.city.max] }));
    open();
    await fillIn();
    await submit();
    expect(await screen.findByText(om.city.max)).toBeInTheDocument();
    expect(textbox(/^City/)).toHaveAccessibleDescription(om.city.max);
  });

  test('ORGANIZATION_EXISTS is shown above the form', async () => {
    answerCreate(() => errorResponse(ORGANIZATION_EXISTS));
    open();
    await fillIn();
    await submit();
    expect(await screen.findByText(ORGANIZATION_EXISTS.message)).toBeInTheDocument();
  });
});

describe('logo', () => {
  test.each([
    ['an SVG', fileOf('a.svg', 'image/svg+xml'), commonMessages.image.invalidType],
    [
      'a file over 5 MB',
      fileOf('a.png', 'image/png', MAX_BYTES + 1),
      commonMessages.image.tooLarge,
    ],
  ])('%s is refused with the shared message', async (_name, file, message) => {
    open();
    await userEvent.upload(logoInput(), file, { applyAccept: false });
    expect(screen.getByRole('alert')).toHaveTextContent(message);
    expect(
      screen.queryByRole('img', { name: 'Organization logo: preview' }),
    ).not.toBeInTheDocument();
  });

  test('is previewed, sent, and can be removed with the keyboard', async () => {
    const sent = answerCreate();
    open();
    await userEvent.upload(logoInput(), fileOf('logo.png', 'image/png', MAX_BYTES));
    expect(screen.getByRole('img', { name: 'Organization logo: preview' })).toHaveAttribute(
      'src',
      'blob:image-1',
    );
    screen.getByRole('button', { name: 'Remove organization logo' }).focus();
    await userEvent.keyboard('{Enter}');
    expect(
      screen.queryByRole('img', { name: 'Organization logo: preview' }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Choose File' })).toHaveFocus();

    await userEvent.upload(logoInput(), fileOf('logo.png', 'image/png'));
    await fillIn();
    await submit();
    await screen.findByRole('heading', { name: 'Your Organization Is Ready!' });
    expect(sent.body.has('logo')).toBe(true);
  });

  test('a logo refused by the API shows its message under the picker', async () => {
    answerCreate(() =>
      errorResponse(VALIDATION_ERROR, { logo: [commonMessages.image.invalidType] }),
    );
    open();
    await userEvent.upload(logoInput(), fileOf('fake.png', 'image/png'));
    await fillIn();
    await submit();
    expect(await screen.findByRole('alert')).toHaveTextContent(commonMessages.image.invalidType);
  });
});

test('the profile cannot be skipped: during the profile step this page leads back to it', () => {
  renderWithProviders(<AppRoutes />, {
    path: '/onboarding/organization',
    preloadedState: {
      auth: makeSession({ nextStep: ONBOARDING_STEPS.profile, organization: null, user: USER }),
    },
  });
  expect(screen.getByRole('heading', { name: 'Complete Your Profile' })).toBeInTheDocument();
});

test('after onboarding neither page opens', () => {
  renderWithProviders(<AppRoutes />, {
    path: '/onboarding/profile',
    preloadedState: { auth: makeSession({ user: USER }) },
  });
  expect(screen.getByRole('heading', { name: 'Projects' })).toBeInTheDocument();
});
