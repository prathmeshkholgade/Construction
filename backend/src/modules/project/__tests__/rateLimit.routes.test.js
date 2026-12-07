import { sequelize } from '../../../models/index.js';
import { createProject } from '../../../test/factories.js';
import { createProjectApi, errorBody } from '../../../test/projectApi.js';
import { REQUESTS_PER_USER_PER_MINUTE } from '../../../middlewares/rateLimiter.js';

// Stage 8 security review: the project routes use the shared per-user limiter.
const api = createProjectApi();
afterAll(async () => {
  await api.users.cleanUp();
  await sequelize.close();
});

test('a user gets a 429 after the limit per minute; another user is not affected', async () => {
  const { token, organization, owner } = await api.addOrganization();
  const project = await createProject(undefined, organization, owner);
  const url = `/api/projects/${project.id}/milestones`;
  for (let sent = 0; sent < REQUESTS_PER_USER_PER_MINUTE; sent += 25) {
    const batch = await Promise.all(Array.from({ length: 25 }, () => api.call(token).get(url)));
    expect(batch.every(({ status }) => status === 200)).toBe(true);
  }
  const refused = await api.call(token).get(url);
  expect(refused.status).toBe(429);
  expect(refused.body).toEqual(errorBody('TOO_MANY_REQUESTS'));

  const colleague = await api.tokenWithRole(organization, 'Member');
  expect((await api.call(colleague).get(url)).status).toBe(200);
});
