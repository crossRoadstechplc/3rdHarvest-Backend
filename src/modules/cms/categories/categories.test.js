import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { signAdminToken } from '../../../lib/jwt.js';
import { createTestApp } from '../../../../tests/helpers/testApp.js';

function adminAuth() {
  const token = signAdminToken({ role: 'admin' }, 300, 'test-secret');
  return { Authorization: `Bearer ${token}` };
}

describe('categories routes', () => {
  it('create category', async () => {
    const { app, db } = createTestApp();

    const response = await request(app)
      .post('/api/admin/categories')
      .set(adminAuth())
      .send({ name: 'News', slug: 'news', description: 'Latest updates' });

    expect(response.status).toBe(201);
    expect(response.body.ok).toBe(true);
    expect(response.body.category.slug).toBe('news');

    db.close();
  });

  it('reject duplicate slug', async () => {
    const { app, db } = createTestApp();

    await request(app)
      .post('/api/admin/categories')
      .set(adminAuth())
      .send({ name: 'News', slug: 'news', description: '' });

    const duplicate = await request(app)
      .post('/api/admin/categories')
      .set(adminAuth())
      .send({ name: 'Announcements', slug: 'news', description: '' });

    expect(duplicate.status).toBe(409);
    expect(duplicate.body.ok).toBe(false);

    db.close();
  });

  it('list categories', async () => {
    const { app, db } = createTestApp();

    await request(app)
      .post('/api/admin/categories')
      .set(adminAuth())
      .send({ name: 'Blog', slug: 'blog', description: '' });

    const adminList = await request(app)
      .get('/api/admin/categories')
      .set(adminAuth());

    const publicList = await request(app).get('/api/categories');

    expect(adminList.status).toBe(200);
    expect(adminList.body.ok).toBe(true);
    expect(Array.isArray(adminList.body.categories)).toBe(true);

    expect(publicList.status).toBe(200);
    expect(publicList.body.ok).toBe(true);
    expect(publicList.body.categories[0].slug).toBe('blog');

    db.close();
  });

  it('update category', async () => {
    const { app, db } = createTestApp();

    const created = await request(app)
      .post('/api/admin/categories')
      .set(adminAuth())
      .send({ name: 'Blog', slug: 'blog', description: 'desc' });

    const id = created.body.category.id;

    const updated = await request(app)
      .put(`/api/admin/categories/${id}`)
      .set(adminAuth())
      .send({ name: 'Insights', slug: 'insights', description: 'updated' });

    expect(updated.status).toBe(200);
    expect(updated.body.ok).toBe(true);
    expect(updated.body.category.name).toBe('Insights');
    expect(updated.body.category.slug).toBe('insights');

    db.close();
  });

  it('delete category', async () => {
    const { app, db } = createTestApp();

    const created = await request(app)
      .post('/api/admin/categories')
      .set(adminAuth())
      .send({ name: 'Delete Me', slug: 'delete-me', description: '' });

    const id = created.body.category.id;

    const deleted = await request(app)
      .delete(`/api/admin/categories/${id}`)
      .set(adminAuth());

    const list = await request(app)
      .get('/api/admin/categories')
      .set(adminAuth());

    expect(deleted.status).toBe(200);
    expect(deleted.body).toEqual({ ok: true });
    expect(list.body.categories.find((c) => c.id === id)).toBeUndefined();

    db.close();
  });
});
