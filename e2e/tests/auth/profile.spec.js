import { authMessages, commonMessages } from '@construction/shared';
import { User } from '../../../backend/src/models/index.js';
import { checkLook, sizes } from '../../fixtures/checkLook.js';
import { solidPng } from '../../fixtures/images.js';
import { expect, PASSWORD, test } from '../../fixtures/test.js';
import { LoginPage } from '../../pages/auth/Login.page.js';
import { ProfilePage } from '../../pages/auth/Profile.page.js';

const ORGANIZATION_PATH = '/onboarding/organization';
let profile;
test.beforeEach(({ page }) => {
  profile = new ProfilePage(page);
});

/** Logs in as a verified user who has not completed the profile. */
async function openPage(page, addUser, changes) {
  const user = await addUser({ firstName: 'Asha', profileCompletedAt: null, ...changes });
  await logIn(page, user.email);
  return user;
}
async function logIn(page, email) {
  const login = new LoginPage(page);
  await login.open();
  await login.logIn(email, PASSWORD);
}
const reload = ({ id }) => User.findByPk(id);
const topBarPhoto = (page) => page.locator('header img[src^="blob:"]');

test('complete the profile without a photo; the next login goes to the organization step, and the profile shows the saved values', async ({
  page,
  addUser,
}) => {
  const user = await openPage(page, addUser, { displayName: 'Old name', jobTitle: 'Old title' });
  await expect(page).toHaveURL('/onboarding/profile');
  await expect(profile.firstName).toHaveValue('Asha');
  await expect(profile.lastName).toHaveValue('Rao');
  await expect(profile.phoneCountry).toHaveValue('IN');
  await expect(profile.phoneNumber).toHaveValue('9876543210');
  await expect(profile.email).toHaveValue(user.email);
  await expect(profile.email).not.toBeEditable();
  await expect(page.getByText('Verified', { exact: true })).toBeVisible();

  await profile.displayName.fill('');
  await profile.jobTitle.fill('Site Engineer');
  await profile.department.selectOption({ label: 'Engineering' });
  await profile.continueButton.click();
  await expect(page).toHaveURL(ORGANIZATION_PATH);

  const saved = await reload(user);
  expect(saved).toMatchObject({
    displayName: null,
    jobTitle: 'Site Engineer',
    department: 'engineering',
  });
  expect(saved.profileCompletedAt).toBeInstanceOf(Date);
  await expect(topBarPhoto(page)).toHaveCount(0);

  await page.getByRole('button', { name: 'Log out' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Log out' }).click();
  await logIn(page, user.email);
  await expect(page).toHaveURL(ORGANIZATION_PATH);
  // "Back" on the organization step may open the saved profile (AUTH-010).
  await page.goto('/onboarding/profile');
  await expect(profile.jobTitle).toHaveValue('Site Engineer');
  await expect(profile.displayName).toHaveValue('');
});

test('complete the profile with a photo; it is shown again after a new login', async ({
  page,
  addUser,
}) => {
  const user = await openPage(page, addUser);
  await profile.uploadButton.focus();
  const [chooser] = await Promise.all([
    page.waitForEvent('filechooser'),
    page.keyboard.press('Enter'),
  ]);
  await chooser.setFiles(solidPng(64, [200, 40, 40]));
  await expect(profile.preview).toHaveAttribute('src', /^blob:/);
  await profile.continueButton.click();
  await expect(page).toHaveURL(ORGANIZATION_PATH);

  const { photoFile } = await reload(user);
  expect(photoFile).toMatch(/^[0-9a-f-]{36}\.png$/);
  await expect(topBarPhoto(page)).toBeVisible();

  await profile.logOut();
  await logIn(page, user.email);
  await expect(page).toHaveURL(ORGANIZATION_PATH);
  await expect(topBarPhoto(page)).toBeVisible();
  const size = await topBarPhoto(page).evaluate((image) => image.naturalWidth);
  expect(size).toBe(64);
});

test('logging out on the step and in again comes back to it, with the saved values', async ({
  page,
  addUser,
}) => {
  const user = await openPage(page, addUser);
  await profile.firstName.fill('Not saved');
  await profile.logOut();
  await logIn(page, user.email);
  await expect(page).toHaveURL('/onboarding/profile');
  await expect(profile.firstName).toHaveValue('Asha');
});

test('a photo can be replaced and removed before saving', async ({ page, addUser }) => {
  const user = await openPage(page, addUser);
  await profile.choosePhoto(solidPng(8, [0, 0, 255]));
  await expect(profile.preview).toBeVisible();
  await profile.removeButton.click();
  await expect(profile.preview).toHaveCount(0);
  await expect(profile.uploadButton).toBeFocused();
  await expect(page.getByText('AR', { exact: true })).toBeVisible();
  await profile.continueButton.click();
  await expect(page).toHaveURL(ORGANIZATION_PATH);
  expect((await reload(user)).photoFile).toBeNull();
});

test('the form and the API reject the same fields with the same messages', async ({
  page,
  request,
  addUser,
}) => {
  const { email } = await openPage(page, addUser);
  const login = await request.post('/api/auth/login', { data: { email, password: PASSWORD } });
  const { accessToken } = (await login.json()).data;
  const headers = { Authorization: `Bearer ${accessToken}` };
  const valid = {
    firstName: 'Asha',
    lastName: 'Rao',
    phoneCountry: 'IN',
    phoneNumber: '9876543210',
  };
  const long = 'a'.repeat(101);

  for (const [field, input, name, value, message] of [
    [profile.firstName, '', 'firstName', '', authMessages.firstName.required],
    [profile.lastName, long, 'lastName', long, authMessages.lastName.max],
    [profile.phoneNumber, '12ab', 'phoneNumber', '12ab', authMessages.phoneNumber.invalid],
    [profile.jobTitle, long, 'jobTitle', long, authMessages.jobTitle.max],
  ]) {
    await page.reload();
    await field.fill(input);
    await profile.continueButton.click();
    await expect(field).toHaveAccessibleDescription(message);
    await expect(page.getByText(message, { exact: true })).toBeVisible();
    const response = await request.put('/api/account/profile', {
      headers,
      multipart: { ...valid, [name]: value },
    });
    expect(response.status()).toBe(422);
    expect((await response.json()).error.fields).toEqual({ [name]: [message] });
  }

  // The browser and the API check the type; only the API sees that a PNG is not one.
  const gif = { name: 'a.gif', mimeType: 'image/gif', buffer: Buffer.from('GIF89a') };
  const fake = { name: 'fake.png', mimeType: 'image/png', buffer: Buffer.from('not an image') };
  for (const [file, onlyApi] of [
    [gif, false],
    [fake, true],
  ]) {
    await page.reload();
    await profile.choosePhoto(file);
    if (onlyApi) await profile.continueButton.click();
    await expect(page.getByRole('alert')).toHaveText(commonMessages.image.invalidType);
    await expect(profile.uploadButton).toHaveAccessibleDescription(
      new RegExp(commonMessages.image.invalidType),
    );
    const response = await request.put('/api/account/profile', {
      headers,
      multipart: { ...valid, photo: file },
    });
    expect(response.status()).toBe(422);
    expect((await response.json()).error.fields).toEqual({
      photo: [commonMessages.image.invalidType],
    });
  }
  await expect(page).toHaveURL('/onboarding/profile');
});

test('profile looks right at every size', async ({ page, addUser, users }) => {
  await openPage(page, addUser, {
    email: users.email('shivam'),
    firstName: 'Shivam',
    lastName: 'Gawali',
    displayName: 'Shivam G.',
    phoneCountry: 'US',
    phoneNumber: '5550192834',
    jobTitle: 'Principal Project Manager',
    department: 'operations',
  });
  await expect(profile.heading).toBeVisible();
  // The address is different in every run.
  await profile.email.evaluate((input) => {
    input.value = 'shivam@example.com';
  });
  for (const size of sizes(1153)) await checkLook(page, 'profile', size, { canScroll: true });
});
