import { rmSync } from 'node:fs';
import {
  commonMessages,
  ERROR_CODES,
  idParamsSchema,
  paginationQuerySchema,
} from '@construction/shared';
import { Router } from 'express';
import jwt from 'jsonwebtoken';
import {
  ConnectionRefusedError,
  ForeignKeyConstraintError,
  UniqueConstraintError,
} from 'sequelize';
import request from 'supertest';
import { createApp } from '../../app.js';
import { env } from '../../config/env.js';
import { sequelize, User } from '../../models/index.js';
import { createCommittedUsers } from '../../test/committedUsers.js';
import { createUser } from '../../test/factories.js';
import { asyncWrap } from '../../utils/asyncWrap.js';
import { signAccessToken } from '../../utils/jwt.js';
import { sendSuccess } from '../../utils/responseHandler.js';
import { authenticate } from '../authenticate.js';
import { createRateLimiter } from '../rateLimiter.js';
import { createUpload } from '../upload.js';
import { validate } from '../validate.js';

const inOneHour = new Date(Date.now() + 60 * 60 * 1000);
const routes = Router();
routes.get(
  '/items/:id',
  validate({ params: idParamsSchema, query: paginationQuerySchema }),
  (req, res) => sendSuccess(res, req.validated),
);
routes.post('/body', validate({ body: paginationQuerySchema }), (req, res) =>
  sendSuccess(res, req.validated.body),
);
routes.get('/me', authenticate, (req, res) => sendSuccess(res, req.auth.user));
const failures = {
  crash: new Error('secret detail'),
  duplicate: new UniqueConstraintError({ message: 'secret detail' }),
  foreignKey: new ForeignKeyConstraintError({ message: 'secret detail' }),
  connection: new ConnectionRefusedError(new Error('secret detail')),
};
routes.get(
  '/fail/:name',
  asyncWrap(async (req) => {
    throw failures[req.params.name];
  }),
);
routes.get('/limited', createRateLimiter({ windowMs: 60_000, limit: 1 }), (req, res) =>
  sendSuccess(res, 'ok'),
);
routes.post(
  '/upload',
  createUpload({ allowedMimeTypes: ['image/png'], maxSizeBytes: 10 }).single('photo'),
  (req, res) => sendSuccess(res, req.file.filename),
);

const app = createApp({ routes });
const errorBody = (code, fields) => ({
  success: false,
  error: { code, message: ERROR_CODES[code].message, ...(fields && { fields }) },
});
const bearer = (token) => ({ Authorization: `Bearer ${token}` });

const users = createCommittedUsers();

afterAll(async () => {
  rmSync(env.UPLOAD_DIR, { recursive: true, force: true });
  await users.cleanUp();
  await sequelize.close();
});

describe('validate', () => {
  test('puts converted data on req.validated', async () => {
    const res = await request(app).get('/api/items/7?page=2');
    expect(res.body.data).toEqual({ params: { id: 7 }, query: { page: 2, pageSize: 20 } });
  });

  test('returns the 422 shape with shared messages from every source', async () => {
    const res = await request(app).get('/api/items/abc?page=0');
    expect(res.status).toBe(422);
    expect(res.body).toEqual(
      errorBody('VALIDATION_ERROR', {
        id: [commonMessages.id.invalid],
        page: [commonMessages.page.invalid],
      }),
    );
  });

  test('rejects unknown body fields', async () => {
    const res = await request(app).post('/api/body').send({ admin: true });
    expect(res.body).toEqual(
      errorBody('VALIDATION_ERROR', { admin: [commonMessages.unknownField] }),
    );
  });
});

describe('errors', () => {
  test('unknown route returns 404', async () => {
    const res = await request(app).get('/api/nope');
    expect(res.status).toBe(404);
    expect(res.body).toEqual(errorBody('NOT_FOUND'));
  });

  test('malformed JSON returns 400', async () => {
    const res = await request(app).post('/api/body').type('json').send('{bad');
    expect(res.status).toBe(400);
    expect(res.body).toEqual(errorBody('BAD_REQUEST'));
  });

  test('a body over the limit returns 413', async () => {
    const res = await request(app)
      .post('/api/body')
      .send({ x: 'a'.repeat(101 * 1024) });
    expect(res.status).toBe(413);
    expect(res.body).toEqual(errorBody('PAYLOAD_TOO_LARGE'));
  });

  test.each([
    ['crash', 500, 'INTERNAL_ERROR'],
    ['duplicate', 409, 'CONFLICT'],
    ['foreignKey', 409, 'CONFLICT'],
    ['connection', 503, 'SERVICE_UNAVAILABLE'],
  ])('a %s error returns %i without its details', async (name, status, code) => {
    const res = await request(app).get(`/api/fail/${name}`);
    expect(res.status).toBe(status);
    expect(res.body).toEqual(errorBody(code));
  });

  test('going over the rate limit returns 429', async () => {
    expect((await request(app).get('/api/limited')).status).toBe(200);
    const res = await request(app).get('/api/limited');
    expect(res.status).toBe(429);
    expect(res.body).toEqual(errorBody('TOO_MANY_REQUESTS'));
  });
});

describe('authenticate', () => {
  const call = (headers) => request(app).get('/api/me').set(headers);
  const addUser = () =>
    createUser(undefined, { email: users.email(), passwordHash: 'x'.repeat(60) });

  test('a valid access token sets req.auth.user, without the password hash', async () => {
    const user = await addUser();
    const res = await call(
      bearer(signAccessToken({ userId: user.id, sessionExpiresAt: inOneHour })),
    );
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ id: user.id, email: user.email, status: 'active' });
    expect(res.body.data).not.toHaveProperty('passwordHash');
  });

  test.each([
    ['no header', () => ({})],
    ['another scheme', () => ({ Authorization: 'Basic abc' })],
    ['a malformed token', () => bearer('abc')],
    ['another secret', (subject) => bearer(jwt.sign({}, 'x'.repeat(32), { subject }))],
    [
      'an expired token',
      (subject) => bearer(jwt.sign({}, env.JWT_ACCESS_SECRET, { subject, expiresIn: -1 })),
    ],
    ['an unsigned token', (sub) => bearer(jwt.sign({ sub }, '', { algorithm: 'none' }))],
  ])('%s returns 401', async (_name, headers) => {
    const user = await addUser();
    const res = await call(headers(String(user.id)));
    expect(res.status).toBe(401);
    expect(res.body).toEqual(errorBody('UNAUTHORIZED'));
  });

  test.each([
    ['blocked', (id) => User.update({ status: 'blocked' }, { where: { id } })],
    ['deleted', (id) => User.destroy({ where: { id } })],
  ])('a user who was %s gets 401 on the next request', async (_name, change) => {
    const { id } = await addUser();
    const headers = bearer(signAccessToken({ userId: id, sessionExpiresAt: inOneHour }));
    expect((await call(headers)).status).toBe(200);
    await change(id);
    const res = await call(headers);
    expect(res.status).toBe(401);
    expect(res.body).toEqual(errorBody('UNAUTHORIZED'));
  });
});

describe('upload', () => {
  const send = (size, options) =>
    request(app).post('/api/upload').attach('photo', Buffer.alloc(size), options);

  test('stores the file under a random name with a safe extension', async () => {
    const res = await send(5, { filename: '../../evil.exe', contentType: 'image/png' });
    expect(res.status).toBe(200);
    expect(res.body.data).toMatch(/^[0-9a-f-]{36}\.png$/);
  });

  test.each([
    ['a file over the limit', 11, 'image/png', commonMessages.upload.tooLarge],
    ['a type not on the list', 5, 'text/html', commonMessages.upload.invalidType],
  ])('rejects %s', async (_name, size, contentType, message) => {
    const res = await send(size, { filename: 'a.png', contentType });
    expect(res.status).toBe(422);
    expect(res.body).toEqual(errorBody('VALIDATION_ERROR', { photo: [message] }));
  });
});

describe('CORS', () => {
  test.each([
    ['http://localhost:5173', 'http://localhost:5173'],
    ['http://evil.example', undefined],
  ])('origin %s gets allow-origin %s', async (origin, expected) => {
    const res = await request(app).get('/api/nope').set('Origin', origin);
    expect(res.headers['access-control-allow-origin']).toBe(expected);
  });
});
