import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { signAdminToken, signSiteToken } from '../src/lib/jwt.js';
import { createTestApp } from './helpers/testApp.js';

describe('auth routes', () => {
  it('supports request-code, verify-code, me, and verified-emails flows', async () => {
    const { app, db } = createTestApp({ generateOTP: () => '123456' });

    const requestRes = await request(app)
      .post('/api/auth/request-code')
      .send({ email: 'user@example.com' });
    expect(requestRes.status).toBe(200);
    expect(requestRes.body.ok).toBe(true);

    const verifyRes = await request(app)
      .post('/api/auth/verify-code')
      .send({ email: 'user@example.com', code: '123456' });

    expect(verifyRes.status).toBe(200);
    expect(verifyRes.body.ok).toBe(true);
    expect(verifyRes.body.token).toBeTypeOf('string');
    expect(verifyRes.body.expiresAt).toBeTypeOf('number');

    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${verifyRes.body.token}`);

    expect(meRes.status).toBe(200);
    expect(meRes.body.ok).toBe(true);
    expect(meRes.body.email).toBe('user@example.com');

    const adminToken = signAdminToken({ role: 'admin' }, 300, 'test-secret');
    const verifiedEmailsRes = await request(app)
      .get('/api/auth/verified-emails')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(verifiedEmailsRes.status).toBe(200);
    expect(verifiedEmailsRes.body.ok).toBe(true);
    expect(Array.isArray(verifiedEmailsRes.body.emails)).toBe(true);
    expect(verifiedEmailsRes.body.emails).toContain('user@example.com');
    expect(typeof verifiedEmailsRes.body.emails[0]).toBe('string');

    db.close();
  });

  it('/api/auth/me returns 401 on missing token', async () => {
    const { app, db } = createTestApp();

    const response = await request(app).get('/api/auth/me');
    expect(response.status).toBe(401);
    expect(response.body).toEqual({ ok: false });

    db.close();
  });

  it('/api/auth/me returns 401 on bad token', async () => {
    const { app, db } = createTestApp();

    const response = await request(app)
      .get('/api/auth/me')
      .set('Authorization', 'Bearer bad-token');

    expect(response.status).toBe(401);
    expect(response.body).toEqual({ ok: false });

    db.close();
  });

  it('rejects non-admin token for /api/auth/verified-emails', async () => {
    const { app, db } = createTestApp();

    const userToken = signSiteToken({ email: 'user@example.com' }, 'test-secret');
    const response = await request(app)
      .get('/api/auth/verified-emails')
      .set('Authorization', `Bearer ${userToken}`);

    expect(response.status).toBe(401);
    expect(response.body).toEqual({ ok: false, error: 'Unauthorized' });

    db.close();
  });
});
