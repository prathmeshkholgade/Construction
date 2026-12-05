import { authMessages, commonMessages, ERROR_CODES, ONBOARDING_STEPS } from '@construction/shared';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { ImagePicker } from '../../../../components/form/ImagePicker.jsx';
import { AppRoutes } from '../../../../routes/AppRoutes.jsx';
import { renderWithProviders } from '../../../../test/renderWithProviders.jsx';
import { apiUrl, errorResponse, server } from '../../../../test/server.js';
import { makeSession } from '../../../../test/session.js';

const { VALIDATION_ERROR } = ERROR_CODES;
const MAX_BYTES = 5 * 1024 * 1024;
const USER = {
  id: 1,
  email: 'shivam@example.test',
  firstName: 'Shivam',
  lastName: 'Gawali',
  displayName: null,
  name: 'Shivam Gawali',
  phoneCountry: 'IN',
  phoneNumber: '9876543210',
  jobTitle: null,
  department: null,
  photoPath: null,
};
const open = (user = {}) =>
  renderWithProviders(<AppRoutes />, {
    path: '/onboarding/profile',
    preloadedState: {
      auth: makeSession({
        nextStep: ONBOARDING_STEPS.profile,
        organization: null,
        user: { ...USER, ...user },
      }),
    },
  });
const ok = (data) => HttpResponse.json({ success: true, data });
const saved = (user = USER) =>
  makeSession({
    accessToken: 'new',
    nextStep: ONBOARDING_STEPS.organization,
    organization: null,
    user,
  });
/** Answers the save and keeps what the page sent. */
function answerSave(respond = () => ok(saved())) {
  const sent = {};
  server.use(
    http.put(apiUrl('/account/profile'), async ({ request }) => {
      sent.body = await request.formData();
      return respond();
    }),
  );
  return sent;
}
const textbox = (name) => screen.getByRole('textbox', { name });
const submit = () =>
  userEvent.click(screen.getByRole('button', { name: 'Continue to Organization Setup' }));
const photoInput = () => screen.getByLabelText('Profile photo');
const fileOf = (name, type, size = 10) => {
  const file = new File(['x'], name, { type });
  Object.defineProperty(file, 'size', { value: size });
  return file;
};

let urls;
beforeEach(() => {
  urls = 0;
  URL.createObjectURL = jest.fn(() => `blob:image-${(urls += 1)}`);
  URL.revokeObjectURL = jest.fn();
});

test('is filled in from the session, with the email locked and verified', () => {
  open({ displayName: 'Shivam G.', jobTitle: 'Engineer', department: 'operations' });
  expect(screen.getByRole('heading', { name: 'Complete Your Profile' })).toBeInTheDocument();
  expect(textbox(/^First Name/)).toHaveValue('Shivam');
  expect(textbox(/^Last Name/)).toHaveValue('Gawali');
  expect(textbox(/^Display Name/)).toHaveValue('Shivam G.');
  expect(textbox('Phone Number')).toHaveValue('9876543210');
  expect(screen.getByRole('combobox', { name: 'Phone Number: country code' })).toHaveValue('IN');
  expect(textbox(/^Job Title/)).toHaveValue('Engineer');
  expect(screen.getByRole('combobox', { name: /^Department/ })).toHaveValue('operations');

  const email = screen.getByRole('textbox', { name: 'Work Email' });
  expect(email).toHaveValue('shivam@example.test');
  expect(email).toHaveAttribute('readonly');
  expect(screen.getByText('Verified')).toBeInTheDocument();
  expect(screen.getByRole('navigation', { name: 'Progress' })).toHaveTextContent(
    'Personal Profile',
  );
  // The steps before are finished, so there is no way back (figma.md, answer 5).
  expect(screen.queryByRole('link', { name: 'Back' })).not.toBeInTheDocument();
  expect(screen.getByText('SG')).toBeInTheDocument();
});

test('saving sends the form and leads to the organization step', async () => {
  const sent = answerSave(() =>
    ok(saved({ ...USER, displayName: 'Shivam G.', name: 'Shivam G.' })),
  );
  const { store } = open();
  await userEvent.type(textbox(/^Display Name/), 'Shivam G.');
  await userEvent.selectOptions(screen.getByRole('combobox', { name: /^Department/ }), 'finance');
  await submit();

  expect(
    await screen.findByRole('heading', { name: 'Create Your Organization' }),
  ).toBeInTheDocument();
  expect(Object.fromEntries(sent.body)).toEqual({
    firstName: 'Shivam',
    lastName: 'Gawali',
    displayName: 'Shivam G.',
    phoneCountry: 'IN',
    phoneNumber: '9876543210',
    jobTitle: '',
    department: 'finance',
    removePhoto: 'false',
  });
  expect(store.getState().auth).toMatchObject({
    accessToken: 'new',
    nextStep: ONBOARDING_STEPS.organization,
    user: { name: 'Shivam G.' },
  });
});

describe('validation: the shared messages under the field', () => {
  const long = 'a'.repeat(101);
  test.each([
    [/^First Name/, '', authMessages.firstName.required],
    [/^First Name/, long, authMessages.firstName.max],
    [/^Last Name/, '', authMessages.lastName.required],
    [/^Last Name/, long, authMessages.lastName.max],
    [/^Display Name/, long, authMessages.displayName.max],
    ['Phone Number', '', authMessages.phoneNumber.required],
    ['Phone Number', '12ab', authMessages.phoneNumber.invalid],
    [/^Job Title/, long, authMessages.jobTitle.max],
  ])('%s = "%s"', async (name, value, message) => {
    const sent = answerSave();
    open();
    const input = textbox(name);
    await userEvent.clear(input);
    if (value) await userEvent.paste(value);
    await submit();
    await waitFor(() => expect(input).toHaveAccessibleDescription(message));
    expect(input).toBeInvalid();
    expect(sent.body).toBeUndefined();
  });

  test('a message of the API goes under its field', async () => {
    answerSave(() => errorResponse(VALIDATION_ERROR, { lastName: [authMessages.lastName.max] }));
    open();
    await submit();
    expect(await screen.findByText(authMessages.lastName.max)).toBeInTheDocument();
    expect(textbox(/^Last Name/)).toHaveAccessibleDescription(authMessages.lastName.max);
  });

  test('another error of the API is shown above the form', async () => {
    answerSave(() => HttpResponse.error());
    open();
    await submit();
    expect(await screen.findByText(commonMessages.networkError)).toBeInTheDocument();
  });
});

describe('photo', () => {
  test.each([
    ['an SVG', fileOf('a.svg', 'image/svg+xml'), commonMessages.image.invalidType],
    ['a GIF', fileOf('a.gif', 'image/gif'), commonMessages.image.invalidType],
    [
      'a file over 5 MB',
      fileOf('a.png', 'image/png', MAX_BYTES + 1),
      commonMessages.image.tooLarge,
    ],
  ])('%s is refused with the shared message', async (_name, file, message) => {
    open();
    await userEvent.upload(photoInput(), file, { applyAccept: false });
    expect(screen.getByRole('alert')).toHaveTextContent(message);
    expect(photoInput()).toHaveAccessibleDescription(expect.stringContaining(message));
    expect(screen.queryByRole('img', { name: 'Profile photo: preview' })).not.toBeInTheDocument();
  });

  test('exactly 5 MB is shown and sent, with its preview', async () => {
    const sent = answerSave();
    open();
    const file = fileOf('me.png', 'image/png', MAX_BYTES);
    await userEvent.upload(photoInput(), file);
    expect(screen.getByRole('img', { name: 'Profile photo: preview' })).toHaveAttribute(
      'src',
      'blob:image-1',
    );
    await submit();
    await screen.findByRole('heading', { name: 'Create Your Organization' });
    // jsdom sends a file only as text: its bytes are checked in the API tests and E2E.
    expect(sent.body.has('photo')).toBe(true);
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:image-1');
  });

  test('the stored photo is loaded with the token and can be removed', async () => {
    server.use(
      http.get(apiUrl('/account/photo'), () =>
        HttpResponse.arrayBuffer(new ArrayBuffer(4), { headers: { 'Content-Type': 'image/png' } }),
      ),
    );
    const sent = answerSave();
    open({ photoPath: '/account/photo?v=a.png' });
    expect(await screen.findByRole('img', { name: 'Profile photo: preview' })).toHaveAttribute(
      'src',
      expect.stringMatching(/^blob:/),
    );
    await userEvent.click(screen.getByRole('button', { name: 'Remove profile photo' }));
    expect(screen.queryByRole('img', { name: 'Profile photo: preview' })).not.toBeInTheDocument();
    expect(screen.getByText('SG')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Upload Photo' })).toHaveFocus();
    await submit();
    await screen.findByRole('heading', { name: 'Create Your Organization' });
    expect(sent.body.get('removePhoto')).toBe('true');
    expect(sent.body.get('photo')).toBeNull();
  });

  test('a photo refused by the API shows its message under the picker', async () => {
    answerSave(() =>
      errorResponse(VALIDATION_ERROR, { photo: [commonMessages.image.invalidType] }),
    );
    open();
    await userEvent.upload(photoInput(), fileOf('fake.png', 'image/png'));
    await submit();
    expect(await screen.findByRole('alert')).toHaveTextContent(commonMessages.image.invalidType);
    expect(screen.getByRole('heading', { name: 'Complete Your Profile' })).toBeInTheDocument();
  });

  test('works with the keyboard', async () => {
    open();
    const click = jest.spyOn(photoInput(), 'click');
    const upload = screen.getByRole('button', { name: 'Upload Photo' });
    upload.focus();
    await userEvent.keyboard('{Enter}');
    expect(click).toHaveBeenCalledTimes(1);
    expect(upload).toHaveAccessibleDescription(expect.stringContaining('JPG, PNG or WebP'));
  });
});

test('the picker shows the progress of the upload', () => {
  render(
    <ImagePicker
      label="Profile photo"
      uploadText="Upload Photo"
      initials="SG"
      hint="Hint"
      progress={40}
      onSelect={() => {}}
      onRemove={() => {}}
    />,
  );
  expect(within(screen.getByRole('status')).getByText('Uploading 40%')).toBeInTheDocument();
});
