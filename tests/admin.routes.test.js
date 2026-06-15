import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createTestApp } from './helpers/testApp.js';

describe('admin routes', () => {
  it('login succeeds with correct password', async () => {
    const { app, db } = createTestApp();

    const response = await request(app)
      .post('/api/admin/login')
      .send({ password: 'admin-pass' });

    expect(response.status).toBe(200);
    expect(response.body.ok).toBe(true);
    expect(response.body.token).toBeTypeOf('string');
    expect(response.body.expiresAt).toBeTypeOf('number');

    db.close();
  });

  it('login fails with wrong password', async () => {
    const { app, db } = createTestApp();

    const response = await request(app)
      .post('/api/admin/login')
      .send({ password: 'wrong' });

    expect(response.status).toBe(401);
    expect(response.body).toEqual({ ok: false, error: 'Invalid credentials' });

    db.close();
  });
});
