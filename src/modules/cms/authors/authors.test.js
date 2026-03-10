import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { signAdminToken } from '../../../lib/jwt.js';
import { createTestApp } from '../../../../tests/helpers/testApp.js';

function adminAuth() {
  const token = signAdminToken({ role: 'admin' }, 300, 'test-secret');
  return { Authorization: `Bearer ${token}` };
}

describe('authors routes', () => {
  it('create author', async () => {
    const { app, db } = createTestApp();

    const response = await request(app)
      .post('/api/admin/authors')
      .set(adminAuth())
      .send({
        name: 'Jane Doe',
        slug: 'jane-doe',
        bio: 'Writer',
        title: 'Editor',
        avatar_url: 'https://example.com/avatar.jpg',
        email: 'jane@example.com',
        linkedin_url: 'https://linkedin.com/in/janedoe',
        is_active: true
      });

    expect(response.status).toBe(201);
    expect(response.body.ok).toBe(true);
    expect(response.body.author.slug).toBe('jane-doe');

    db.close();
  });

  it('list authors', async () => {
    const { app, db } = createTestApp();

    await request(app)
      .post('/api/admin/authors')
      .set(adminAuth())
      .send({ name: 'Jane Doe', slug: 'jane-doe', is_active: true });

    const response = await request(app)
      .get('/api/admin/authors')
      .set(adminAuth());

    expect(response.status).toBe(200);
    expect(response.body.ok).toBe(true);
    expect(Array.isArray(response.body.authors)).toBe(true);
    expect(response.body.authors[0].slug).toBe('jane-doe');

    db.close();
  });

  it('update author', async () => {
    const { app, db } = createTestApp();

    const created = await request(app)
      .post('/api/admin/authors')
      .set(adminAuth())
      .send({ name: 'Jane Doe', slug: 'jane-doe', is_active: true });

    const id = created.body.author.id;

    const updated = await request(app)
      .put(`/api/admin/authors/${id}`)
      .set(adminAuth())
      .send({
        name: 'Jane Smith',
        slug: 'jane-smith',
        bio: 'Updated bio',
        title: 'Lead Editor',
        avatar_url: 'https://example.com/new.jpg',
        email: 'janesmith@example.com',
        linkedin_url: 'https://linkedin.com/in/janesmith',
        is_active: true
      });

    expect(updated.status).toBe(200);
    expect(updated.body.ok).toBe(true);
    expect(updated.body.author.name).toBe('Jane Smith');
    expect(updated.body.author.slug).toBe('jane-smith');

    db.close();
  });

  it('delete author', async () => {
    const { app, db } = createTestApp();

    const created = await request(app)
      .post('/api/admin/authors')
      .set(adminAuth())
      .send({ name: 'Delete Me', slug: 'delete-me', is_active: true });

    const id = created.body.author.id;

    const deleted = await request(app)
      .delete(`/api/admin/authors/${id}`)
      .set(adminAuth());

    const list = await request(app)
      .get('/api/admin/authors')
      .set(adminAuth());

    expect(deleted.status).toBe(200);
    expect(deleted.body).toEqual({ ok: true });
    expect(list.body.authors.find((a) => a.id === id)).toBeUndefined();

    db.close();
  });

  it('public authors returns only active ones', async () => {
    const { app, db } = createTestApp();

    await request(app)
      .post('/api/admin/authors')
      .set(adminAuth())
      .send({ name: 'Active Author', slug: 'active-author', is_active: true });

    await request(app)
      .post('/api/admin/authors')
      .set(adminAuth())
      .send({ name: 'Inactive Author', slug: 'inactive-author', is_active: false });

    const publicResponse = await request(app).get('/api/authors');

    expect(publicResponse.status).toBe(200);
    expect(publicResponse.body.ok).toBe(true);
    expect(publicResponse.body.authors.some((a) => a.slug === 'active-author')).toBe(true);
    expect(publicResponse.body.authors.some((a) => a.slug === 'inactive-author')).toBe(false);

    db.close();
  });
});
