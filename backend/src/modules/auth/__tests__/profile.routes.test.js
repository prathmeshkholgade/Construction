import { existsSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { authMessages, commonMessages, ERROR_CODES, ONBOARDING_STEPS } from '@construction/shared';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { createApp } from '../../../app.js';
import { env } from '../../../config/env.js';
import { sequelize, User } from '../../../models/index.js';
import { createCommittedUsers } from '../../../test/committedUsers.js';
import {
  createMembership,
  createOrganization,
  createUser,
  findBuiltInRole,
} from '../../../test/factories.js';
import { signAccessToken } from '../../../utils/jwt.js';
import * as profileRepository from '../profile.repository.js';

const MINUTE = 60 * 1000;
const MAX_BYTES = 5 * 1024 * 1024;
const app = createApp();
const users = createCommittedUsers();

afterEach(() => jest.restoreAllMocks());
afterAll(async () => {
  await users.cleanUp();
  await sequelize.close();
});

const START = {
  png: [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a],
  jpeg: [0xff, 0xd8, 0xff, 0xe0],
  webp: [...Buffer.from('RIFF'), 0, 0, 0, 0, ...Buffer.from('WEBP')],
  gif: [...Buffer.from('GIF89a')],
};
/** A file that starts like the given type, filled to `size` bytes. */
const image = (kind, size = 64) => {
  const buffer = Buffer.alloc(size);
  Buffer.from(START[kind]).copy(buffer);
  return buffer;
};
const PROFILE = {
  firstName: 'Shivam',
  lastName: 'Gawali',
  phoneCountry: 'IN',
  phoneNumber: '9876543210',
};

const addUser = (changes) =>
  createUser(undefined, {
    email: users.email(),
    firstName: 'Ravi',
    lastName: 'Rao',
    phoneCountry: 'IN',
    phoneNumber: '9123456780',
    emailVerifiedAt: new Date(),
    ...changes,
  });
const tokenOf = (user, organizationId) =>
  signAccessToken({
    userId: user.id,
    organizationId,
    latestExpiry: new Date(Date.now() + 60 * MINUTE),
  });
/** Sends the form as the browser does: multipart, with an optional photo. */
function save(user, fields = PROFILE, { photo, organizationId } = {}) {
  const call = request(app)
    .put('/api/account/profile')
    .set('Authorization', `Bearer ${tokenOf(user, organizationId)}`);
  for (const [name, value] of Object.entries(fields)) call.field(name, value);
  if (photo) call.attach('photo', photo.buffer, photo.options);
  return call;
}
const photoOf = (kind, size, options = {}) => ({
  buffer: image(kind, size),
  options: { filename: `me.${kind}`, contentType: `image/${kind}`, ...options },
});
const readPhoto = (user) =>
  request(app)
    .get('/api/account/photo')
    .set('Authorization', `Bearer ${tokenOf(user)}`)
    .buffer(true)
    .parse((res, done) => {
      const chunks = [];
      res.on('data', (chunk) => chunks.push(chunk));
      res.on('end', () => done(null, Buffer.concat(chunks)));
    });
const reload = ({ id }) => User.findByPk(id);
const stored = (file) => existsSync(path.join(path.resolve(env.UPLOAD_DIR), file));
const listUploads = () =>
  existsSync(env.UPLOAD_DIR) ? readdirSync(path.resolve(env.UPLOAD_DIR)) : [];
/** The new file is deleted when the answer has been sent, so give it a moment. */
async function expectNoNewFiles(before) {
  for (let i = 0; i < 50 && listUploads().length > before.length; i += 1) {
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
  expect(listUploads().filter((file) => !before.includes(file))).toEqual([]);
}
const errorBody = (code, fields) => ({
  success: false,
  error: { code, message: ERROR_CODES[code].message, ...(fields && { fields }) },
});
const expectPhotoError = (res, message) => {
  expect(res.status).toBe(422);
  expect(res.body).toEqual(errorBody('VALIDATION_ERROR', { photo: [message] }));
};

describe('PUT /api/account/profile', () => {
  test('saves the profile, completes the step and returns the session', async () => {
    const user = await addUser();
    const fields = {
      ...PROFILE,
      displayName: '  Shivam   G. ',
      jobTitle: 'Principal Project Manager',
      department: 'operations',
    };
    const res = await save(user, fields);

    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({
      nextStep: ONBOARDING_STEPS.organization,
      organization: null,
      permissions: [],
      user: {
        id: user.id,
        email: user.email,
        firstName: 'Shivam',
        lastName: 'Gawali',
        displayName: 'Shivam G.',
        name: 'Shivam G.',
        phoneNumber: '9876543210',
        jobTitle: 'Principal Project Manager',
        department: 'operations',
        photoPath: null,
      },
    });
    const { exp } = jwt.decode(res.body.data.accessToken);
    expect(exp).toBeLessThanOrEqual(jwt.decode(tokenOf(user)).exp);

    const saved = await reload(user);
    expect(saved.profileCompletedAt).toBeInstanceOf(Date);
    const again = await save(user, fields);
    expect(again.status).toBe(200);
    expect((await reload(user)).profileCompletedAt).toEqual(saved.profileCompletedAt);
  });

  test('empties the optional fields, and the name falls back to "First Last"', async () => {
    const user = await addUser({ displayName: 'Old', jobTitle: 'Old', department: 'finance' });
    const res = await save(user, { ...PROFILE, displayName: '', jobTitle: ' ', department: '' });
    expect(res.status).toBe(200);
    expect(res.body.data.user).toMatchObject({
      displayName: null,
      name: 'Shivam Gawali',
      jobTitle: null,
      department: null,
    });
  });

  test('also accepts JSON without a photo', async () => {
    const user = await addUser();
    const res = await request(app)
      .put('/api/account/profile')
      .set('Authorization', `Bearer ${tokenOf(user)}`)
      .send(PROFILE);
    expect(res.status).toBe(200);
  });

  test('keeps the organization of the token while the user is a member', async () => {
    const user = await addUser({ profileCompletedAt: new Date() });
    const organization = await createOrganization(undefined, user);
    const role = await findBuiltInRole(undefined, 'Super Administrator');
    await createMembership(undefined, user, organization, role);

    const res = await save(user, PROFILE, { organizationId: organization.id });
    expect(res.body.data).toMatchObject({ nextStep: null, organization: { id: organization.id } });
    expect(jwt.decode(res.body.data.accessToken).organizationId).toBe(organization.id);

    const stranger = await addUser();
    const other = await save(stranger, PROFILE, { organizationId: organization.id });
    expect(other.body.data.organization).toBeNull();
    expect(jwt.decode(other.body.data.accessToken).organizationId).toBeNull();
  });

  describe('photo', () => {
    test('is added, replaced and removed; the old file goes only after saving', async () => {
      const user = await addUser();
      const first = await save(user, PROFILE, { photo: photoOf('png') });
      expect(first.status).toBe(200);
      const firstFile = (await reload(user)).photoFile;
      expect(firstFile).toMatch(/^[0-9a-f-]{36}\.png$/);
      expect(first.body.data.user.photoPath).toBe(`/account/photo?v=${firstFile}`);
      expect(stored(firstFile)).toBe(true);

      // Another photo replaces it, also when removePhoto is sent with it.
      const second = await save(
        user,
        { ...PROFILE, removePhoto: 'true' },
        { photo: photoOf('webp') },
      );
      const secondFile = (await reload(user)).photoFile;
      expect(second.body.data.user.photoPath).toBe(`/account/photo?v=${secondFile}`);
      expect(secondFile).toMatch(/\.webp$/);
      expect(stored(firstFile)).toBe(false);

      // Saving without a photo keeps it.
      await save(user, { ...PROFILE, removePhoto: 'false' });
      expect((await reload(user)).photoFile).toBe(secondFile);

      const removed = await save(user, { ...PROFILE, removePhoto: 'true' });
      expect(removed.body.data.user.photoPath).toBeNull();
      expect((await reload(user)).photoFile).toBeNull();
      expect(stored(secondFile)).toBe(false);
    });

    test('the new file is deleted and the old one kept when saving fails', async () => {
      const user = await addUser();
      await save(user, PROFILE, { photo: photoOf('jpeg') });
      const oldFile = (await reload(user)).photoFile;
      const before = listUploads();

      const invalid = await save(user, { ...PROFILE, firstName: '' }, { photo: photoOf('png') });
      expect(invalid.status).toBe(422);
      await expectNoNewFiles(before);

      jest.spyOn(profileRepository, 'updateProfile').mockRejectedValueOnce(new Error('disk full'));
      const crashed = await save(user, PROFILE, { photo: photoOf('png') });
      expect(crashed.status).toBe(500);
      await expectNoNewFiles(before);

      expect((await reload(user)).photoFile).toBe(oldFile);
      expect(stored(oldFile)).toBe(true);
    });

    test.each([
      [
        'an SVG',
        {
          buffer: Buffer.from('<svg/>'),
          options: { filename: 'a.svg', contentType: 'image/svg+xml' },
        },
        commonMessages.image.invalidType,
      ],
      ['a GIF', photoOf('gif'), commonMessages.image.invalidType],
      [
        'a text file that claims to be a PNG',
        { buffer: Buffer.from('hello'), options: { filename: 'a.png', contentType: 'image/png' } },
        commonMessages.image.invalidType,
      ],
      [
        'a JPG that is really a PNG',
        photoOf('png', 64, { contentType: 'image/jpeg' }),
        commonMessages.image.invalidType,
      ],
      ['a file one byte over 5 MB', photoOf('png', MAX_BYTES + 1), commonMessages.image.tooLarge],
    ])('refuses %s with the shared message and keeps nothing', async (_name, photo, message) => {
      const user = await addUser();
      const before = listUploads();
      expectPhotoError(await save(user, PROFILE, { photo }), message);
      await expectNoNewFiles(before);
      expect((await reload(user)).profileCompletedAt).toBeNull();
    });

    test('accepts exactly 5 MB', async () => {
      const res = await save(await addUser(), PROFILE, { photo: photoOf('png', MAX_BYTES) });
      expect(res.status).toBe(200);
    });

    test('a file in another field is refused', async () => {
      const res = await request(app)
        .put('/api/account/profile')
        .set('Authorization', `Bearer ${tokenOf(await addUser())}`)
        .attach('avatar', image('png'), { filename: 'a.png', contentType: 'image/png' });
      expect(res.status).toBe(422);
      expect(res.body.error.fields).toEqual({ avatar: [commonMessages.upload.unexpected] });
    });
  });

  describe('validation: the same shared messages as the form', () => {
    const long = 'a'.repeat(101);
    test.each([
      ['firstName', '', authMessages.firstName.required],
      ['firstName', '   ', authMessages.firstName.required],
      ['firstName', long, authMessages.firstName.max],
      ['lastName', '', authMessages.lastName.required],
      ['lastName', long, authMessages.lastName.max],
      ['displayName', long, authMessages.displayName.max],
      ['displayName', 5, authMessages.displayName.invalid],
      ['jobTitle', long, authMessages.jobTitle.max],
      ['jobTitle', true, authMessages.jobTitle.invalid],
      ['department', 'sales', authMessages.department.invalid],
      ['phoneCountry', 'XX', authMessages.phoneCountry.invalid],
      ['phoneCountry', '', authMessages.phoneCountry.invalid],
      ['phoneNumber', '', authMessages.phoneNumber.required],
      ['phoneNumber', '12ab', authMessages.phoneNumber.invalid],
      ['phoneNumber', '123', authMessages.phoneNumber.invalid],
      ['removePhoto', 'maybe', authMessages.removePhoto.invalid],
      ['photoFile', 'x.png', commonMessages.unknownField],
    ])('%s = %j', async (field, value, message) => {
      const user = await addUser();
      const res = await request(app)
        .put('/api/account/profile')
        .set('Authorization', `Bearer ${tokenOf(user)}`)
        .send({ ...PROFILE, [field]: value });
      expect(res.status).toBe(422);
      expect(res.body).toEqual(errorBody('VALIDATION_ERROR', { [field]: [message] }));
      expect((await reload(user)).profileCompletedAt).toBeNull();
    });
  });

  test('an unverified user gets 403 EMAIL_NOT_VERIFIED and no file is kept', async () => {
    const user = await addUser({ emailVerifiedAt: null });
    const before = listUploads();
    const res = await save(user, PROFILE, { photo: photoOf('png') });
    expect(res.status).toBe(403);
    expect(res.body).toEqual(errorBody('EMAIL_NOT_VERIFIED'));
    await expectNoNewFiles(before);
  });

  test('needs a login', async () => {
    const res = await request(app).put('/api/account/profile').send(PROFILE);
    expect(res.status).toBe(401);
  });
});

describe('GET /api/account/photo', () => {
  test('sends the own photo with its real type, and the browser may not guess', async () => {
    const user = await addUser();
    const photo = photoOf('webp');
    await save(user, PROFILE, { photo });

    const res = await readPhoto(user);
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toBe('image/webp');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['cache-control']).toBe('private, no-cache');
    expect(Buffer.compare(res.body, photo.buffer)).toBe(0);
  });

  test('another user never gets it: there is no user ID to ask for', async () => {
    const owner = await addUser();
    await save(owner, PROFILE, { photo: photoOf('png') });
    const other = await addUser();
    const res = await readPhoto(other);
    expect(res.status).toBe(404);
    const withId = await request(app)
      .get(`/api/account/photo?userId=${owner.id}`)
      .set('Authorization', `Bearer ${tokenOf(other)}`);
    expect(withId.status).toBe(404);
  });

  test('404 when the file is gone', async () => {
    const user = await addUser({ photoFile: '00000000-0000-4000-8000-000000000000.png' });
    expect((await readPhoto(user)).status).toBe(404);
  });

  test('an unverified user gets 403 EMAIL_NOT_VERIFIED', async () => {
    const res = await readPhoto(await addUser({ emailVerifiedAt: null }));
    expect(res.status).toBe(403);
  });
});
