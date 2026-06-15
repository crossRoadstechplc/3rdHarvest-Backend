import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { signAdminToken } from '../src/lib/jwt.js';
import { createTestApp } from './helpers/testApp.js';

describe('users routes', () => {
  it('supports admin create, login, and verify-otp flows', async () => {
    const { app, db, sentOtps } = createTestApp({ generateOTP: () => '123456' });
    const adminToken = signAdminToken({ role: 'admin' }, 300, 'test-secret');

    const createRes = await request(app)
      .post('/api/admin/users')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Editor User',
        email: 'editor@example.com',
        password: 'password123'
      });

    expect(createRes.status).toBe(201);
    expect(createRes.body.ok).toBe(true);
    expect(createRes.body.user).toMatchObject({
      name: 'Editor User',
      email: 'editor@example.com',
      role: 'editor'
    });

    const loginRes = await request(app)
      .post('/api/users/login')
      .send({ email: 'editor@example.com', password: 'password123' });

    expect(loginRes.status).toBe(200);
    expect(loginRes.body.ok).toBe(true);
    expect(sentOtps).toEqual([{ email: 'editor@example.com', otp: '123456' }]);

    const verifyRes = await request(app)
      .post('/api/users/verify-otp')
      .send({ email: 'editor@example.com', code: '123456' });

    expect(verifyRes.status).toBe(200);
    expect(verifyRes.body.ok).toBe(true);
    expect(verifyRes.body.token).toBeTypeOf('string');
    expect(verifyRes.body.expiresAt).toBeTypeOf('number');
    expect(verifyRes.body.user).toMatchObject({
      name: 'Editor User',
      email: 'editor@example.com',
      role: 'editor',
      is_active: true
    });
    expect(verifyRes.body.user.last_logged_in_at).toBeTypeOf('string');

    db.close();
  });

  it('returns 409 when creating a duplicate user email', async () => {
    const { app, db } = createTestApp();
    const adminToken = signAdminToken({ role: 'admin' }, 300, 'test-secret');
    const payload = {
      name: 'Editor User',
      email: 'duplicate@example.com',
      password: 'password123'
    };

    const firstRes = await request(app)
      .post('/api/admin/users')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(payload);

    expect(firstRes.status).toBe(201);

    const duplicateRes = await request(app)
      .post('/api/admin/users')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(payload);

    expect(duplicateRes.status).toBe(409);
    expect(duplicateRes.body).toEqual({ ok: false, error: 'Email already exists' });

    db.close();
  });

  it('returns 401 for invalid login credentials', async () => {
    const { app, db } = createTestApp();
    const adminToken = signAdminToken({ role: 'admin' }, 300, 'test-secret');

    await request(app)
      .post('/api/admin/users')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Editor User',
        email: 'editor@example.com',
        password: 'password123'
      });

    const wrongPasswordRes = await request(app)
      .post('/api/users/login')
      .send({ email: 'editor@example.com', password: 'wrong-password' });

    expect(wrongPasswordRes.status).toBe(401);
    expect(wrongPasswordRes.body).toEqual({ ok: false, error: 'Invalid credentials' });

    const unknownEmailRes = await request(app)
      .post('/api/users/login')
      .send({ email: 'missing@example.com', password: 'password123' });

    expect(unknownEmailRes.status).toBe(401);
    expect(unknownEmailRes.body).toEqual({ ok: false, error: 'Invalid credentials' });

    db.close();
  });

  it('returns 400 for invalid otp', async () => {
    const { app, db } = createTestApp({ generateOTP: () => '123456' });
    const adminToken = signAdminToken({ role: 'admin' }, 300, 'test-secret');

    await request(app)
      .post('/api/admin/users')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Editor User',
        email: 'editor@example.com',
        password: 'password123'
      });

    await request(app)
      .post('/api/users/login')
      .send({ email: 'editor@example.com', password: 'password123' });

    const verifyRes = await request(app)
      .post('/api/users/verify-otp')
      .send({ email: 'editor@example.com', code: '000000' });

    expect(verifyRes.status).toBe(400);
    expect(verifyRes.body).toEqual({ ok: false, error: 'Invalid code' });

    db.close();
  });

  it('requires admin auth to create users', async () => {
    const { app, db } = createTestApp();

    const response = await request(app).post('/api/admin/users').send({
      name: 'Editor User',
      email: 'editor@example.com',
      password: 'password123'
    });

    expect(response.status).toBe(401);
    expect(response.body).toEqual({ ok: false, error: 'Unauthorized' });

    db.close();
  });

  it('lists registered users for admin', async () => {
    const { app, db } = createTestApp();
    const adminToken = signAdminToken({ role: 'admin' }, 300, 'test-secret');

    await request(app)
      .post('/api/admin/users')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Listed User',
        email: 'listed@example.com',
        password: 'password123'
      });

    const response = await request(app)
      .get('/api/admin/users')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(response.status).toBe(200);
    expect(response.body.ok).toBe(true);
    expect(response.body.users.length).toBeGreaterThan(0);
    expect(response.body.users[0]).toMatchObject({
      name: 'Listed User',
      email: 'listed@example.com',
      role: 'editor',
      is_active: true,
      last_logged_in_at: null
    });

    db.close();
  });

  it('deletes registered users for admin', async () => {
    const { app, db } = createTestApp();
    const adminToken = signAdminToken({ role: 'admin' }, 300, 'test-secret');

    const createRes = await request(app)
      .post('/api/admin/users')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Delete Me',
        email: 'delete-me@example.com',
        password: 'password123'
      });

    const deleteRes = await request(app)
      .delete(`/api/admin/users/${createRes.body.user.id}`)
      .set('Authorization', `Bearer ${adminToken}`);

    expect(deleteRes.status).toBe(200);
    expect(deleteRes.body).toEqual({ ok: true });

    const listRes = await request(app)
      .get('/api/admin/users')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(listRes.body.users).toEqual([]);

    const missingDeleteRes = await request(app)
      .delete(`/api/admin/users/${createRes.body.user.id}`)
      .set('Authorization', `Bearer ${adminToken}`);

    expect(missingDeleteRes.status).toBe(404);
    expect(missingDeleteRes.body).toEqual({ ok: false, error: 'User not found' });

    db.close();
  });
});
