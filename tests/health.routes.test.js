import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createTestApp } from './helpers/testApp.js';

describe('health route', () => {
  it('returns healthy status when database is available', async () => {
    const { app, db } = createTestApp();

    const response = await request(app).get('/api/health');

    expect(response.status).toBe(200);
    expect(response.body.ok).toBe(true);
    expect(response.body.status).toBe('healthy');
    expect(response.body.timestamp).toBeTypeOf('string');

    db.close();
  });
});
