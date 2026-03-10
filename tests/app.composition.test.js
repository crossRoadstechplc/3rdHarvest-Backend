import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { signAdminToken } from '../src/lib/jwt.js';
import { createTestApp } from './helpers/testApp.js';

function adminAuth() {
  const token = signAdminToken({ role: 'admin' }, 300, 'test-secret');
  return { Authorization: `Bearer ${token}` };
}

describe('app composition', () => {
  it('boots with all key routes mounted', async () => {
    const { app, db } = createTestApp({ generateOTP: () => '123456' });

    const checks = await Promise.all([
      request(app).post('/api/auth/request-code').send({ email: 'routecheck@example.com' }),
      request(app).post('/api/admin/login').send({ password: 'admin-pass' }),
      request(app).get('/api/auth/me'),
      request(app).get('/api/auth/verified-emails').set(adminAuth()),
      request(app).get('/api/admin/leads').set(adminAuth()),
      request(app).get('/api/admin/categories').set(adminAuth()),
      request(app).get('/api/admin/tags').set(adminAuth()),
      request(app).get('/api/admin/authors').set(adminAuth()),
      request(app).get('/api/admin/posts').set(adminAuth()),
      request(app).get('/api/admin/newsletter-subscriptions').set(adminAuth()),
      request(app).post('/api/admin/uploads/image'),
      request(app).get('/api/categories'),
      request(app).get('/api/tags'),
      request(app).get('/api/authors'),
      request(app).get('/api/posts'),
      request(app).post('/api/newsletter/subscribe').send({ email: 'route-news@example.com' }),
      request(app).get('/uploads/does-not-exist.jpg')
    ]);

    expect(checks[0].status).toBe(200);
    expect(checks[1].status).toBe(200);
    expect(checks[2].status).toBe(401);
    expect(checks[10].status).toBe(401);
    expect(checks[16].status).toBe(404);

    for (const response of checks.slice(3, 10)) {
      expect(response.status).toBe(200);
    }

    for (const response of checks.slice(11, 16)) {
      expect(response.status).toBe(200);
    }

    db.close();
  });

  it('unknown route returns 404', async () => {
    const { app, db } = createTestApp();

    const response = await request(app).get('/api/does-not-exist');

    expect(response.status).toBe(404);

    db.close();
  });

  it('representative smoke tests pass', async () => {
    const { app, db } = createTestApp({ generateOTP: () => '123456' });

    const requestCode = await request(app)
      .post('/api/auth/request-code')
      .send({ email: 'smoke@example.com' });

    const verifyCode = await request(app)
      .post('/api/auth/verify-code')
      .send({ email: 'smoke@example.com', code: '123456' });

    const publicPosts = await request(app).get('/api/posts');

    expect(requestCode.status).toBe(200);
    expect(verifyCode.status).toBe(200);
    expect(verifyCode.body.ok).toBe(true);
    expect(publicPosts.status).toBe(200);
    expect(publicPosts.body.ok).toBe(true);

    db.close();
  });
});
