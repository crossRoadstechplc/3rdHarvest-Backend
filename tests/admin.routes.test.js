import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { signAdminToken } from '../src/lib/jwt.js';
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

  it('all admin lead endpoints are protected without token', async () => {
    const { app, db } = createTestApp();

    const detailed = await request(app).get('/api/admin/leads');
    const emails = await request(app).get('/api/admin/leads/emails');

    expect(detailed.status).toBe(401);
    expect(detailed.body).toEqual({ ok: false, error: 'Unauthorized' });
    expect(emails.status).toBe(401);
    expect(emails.body).toEqual({ ok: false, error: 'Unauthorized' });

    db.close();
  });

  it('/api/admin/leads returns detailed rows', async () => {
    const { app, db } = createTestApp({ generateOTP: () => '123456' });

    await request(app).post('/api/auth/request-code').send({ email: 'full@example.com' });
    await request(app).post('/api/auth/verify-code').send({ email: 'full@example.com', code: '123456' });

    const adminToken = signAdminToken({ role: 'admin' }, 300, 'test-secret');
    const response = await request(app)
      .get('/api/admin/leads')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(response.status).toBe(200);
    expect(response.body.ok).toBe(true);
    expect(response.body.leads.length).toBeGreaterThan(0);
    expect(response.body.leads[0]).toHaveProperty('id');
    expect(response.body.leads[0]).toHaveProperty('email');
    expect(response.body.leads[0]).toHaveProperty('first_verified_at');
    expect(response.body.leads[0]).toHaveProperty('last_verified_at');
    expect(response.body.leads[0]).toHaveProperty('verify_count');

    db.close();
  });

  it('/api/admin/leads/emails returns string array', async () => {
    const { app, db } = createTestApp({ generateOTP: () => '123456' });

    await request(app).post('/api/auth/request-code').send({ email: 'lead-export@example.com' });
    await request(app).post('/api/auth/verify-code').send({ email: 'lead-export@example.com', code: '123456' });

    const adminToken = signAdminToken({ role: 'admin' }, 300, 'test-secret');
    const response = await request(app)
      .get('/api/admin/leads/emails')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(response.status).toBe(200);
    expect(response.body.ok).toBe(true);
    expect(Array.isArray(response.body.emails)).toBe(true);
    expect(response.body.emails).toContain('lead-export@example.com');
    expect(typeof response.body.emails[0]).toBe('string');

    db.close();
  });
});
