import { ERROR_CODES } from '@construction/shared';
import request from 'supertest';
import { createApp } from '../../../app.js';
import * as healthRepository from '../health.repository.js';

jest.mock('../health.repository.js');

describe('GET /api/health', () => {
  test('returns 200 when the database answers', async () => {
    healthRepository.pingDatabase.mockResolvedValue();
    const res = await request(createApp()).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ success: true, data: { status: 'ok', database: 'up' } });
  });

  test('returns 503 without leaking details when the database is down', async () => {
    healthRepository.pingDatabase.mockRejectedValue(new Error('secret host refused'));
    const res = await request(createApp()).get('/api/health');
    const { code, message } = ERROR_CODES.SERVICE_UNAVAILABLE;
    expect(res.status).toBe(503);
    expect(res.body).toEqual({ success: false, error: { code, message } });
  });
});
