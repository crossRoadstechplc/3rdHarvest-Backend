import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { signAdminToken } from '../../../lib/jwt.js';
import { createTestApp } from '../../../../tests/helpers/testApp.js';

function adminAuth() {
  const token = signAdminToken({ role: 'admin' }, 300, 'test-secret');
  return { Authorization: `Bearer ${token}` };
}

describe('tags routes', () => {
  it('create tag', async () => {
    const { app, db } = createTestApp();

    const response = await request(app)
      .post('/api/admin/tags')
      .set(adminAuth())
      .send({ name: 'AI', slug: 'ai' });

    expect(response.status).toBe(201);
    expect(response.body.ok).toBe(true);
    expect(response.body.tag.slug).toBe('ai');

    db.close();
  });

  it('list tags', async () => {
    const { app, db } = createTestApp();

    await request(app)
      .post('/api/admin/tags')
      .set(adminAuth())
      .send({ name: 'AI', slug: 'ai' });

    const adminList = await request(app)
      .get('/api/admin/tags')
      .set(adminAuth());

    const publicList = await request(app).get('/api/tags');

    expect(adminList.status).toBe(200);
    expect(adminList.body.ok).toBe(true);
    expect(Array.isArray(adminList.body.tags)).toBe(true);

    expect(publicList.status).toBe(200);
    expect(publicList.body.ok).toBe(true);
    expect(publicList.body.tags[0].slug).toBe('ai');

    db.close();
  });

  it('reject duplicate slug', async () => {
    const { app, db } = createTestApp();

    await request(app)
      .post('/api/admin/tags')
      .set(adminAuth())
      .send({ name: 'AI', slug: 'ai' });

    const duplicate = await request(app)
      .post('/api/admin/tags')
      .set(adminAuth())
      .send({ name: 'ML', slug: 'ai' });

    expect(duplicate.status).toBe(409);
    expect(duplicate.body.ok).toBe(false);

    db.close();
  });

  it('update tag', async () => {
    const { app, db } = createTestApp();

    const created = await request(app)
      .post('/api/admin/tags')
      .set(adminAuth())
      .send({ name: 'AI', slug: 'ai' });

    const id = created.body.tag.id;

    const updated = await request(app)
      .put(`/api/admin/tags/${id}`)
      .set(adminAuth())
      .send({ name: 'Machine Learning', slug: 'machine-learning' });

    expect(updated.status).toBe(200);
    expect(updated.body.ok).toBe(true);
    expect(updated.body.tag.name).toBe('Machine Learning');
    expect(updated.body.tag.slug).toBe('machine-learning');

    db.close();
  });

  it('delete tag', async () => {
    const { app, db } = createTestApp();

    const created = await request(app)
      .post('/api/admin/tags')
      .set(adminAuth())
      .send({ name: 'Delete Me', slug: 'delete-me' });

    const id = created.body.tag.id;

    const deleted = await request(app)
      .delete(`/api/admin/tags/${id}`)
      .set(adminAuth());

    const list = await request(app)
      .get('/api/admin/tags')
      .set(adminAuth());

    expect(deleted.status).toBe(200);
    expect(deleted.body).toEqual({ ok: true });
    expect(list.body.tags.find((t) => t.id === id)).toBeUndefined();

    db.close();
  });
});
