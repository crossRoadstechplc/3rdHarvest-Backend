import fs from 'fs';
import path from 'path';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { signAdminToken } from '../../lib/jwt.js';
import { createTestApp } from '../../../tests/helpers/testApp.js';
import {
  createTempUploadsDir,
  removeTempUploadsDir
} from '../../../tests/helpers/tempUploadsDir.js';

function adminAuth() {
  const token = signAdminToken({ role: 'admin' }, 300, 'test-secret');
  return { Authorization: `Bearer ${token}` };
}

function createPost(db, slug) {
  db.prepare(`
    INSERT INTO posts (title, slug, content_html, status)
    VALUES (?, ?, '<p>ok</p>', 'draft')
  `).run(`Post ${slug}`, slug);
  return db.prepare('SELECT id FROM posts WHERE slug = ?').get(slug).id;
}

describe('media upload routes', () => {
  it('valid image upload succeeds', async () => {
    const uploadsDir = createTempUploadsDir();
    const { app, db } = createTestApp({ env: { UPLOADS_DIR: uploadsDir } });

    const response = await request(app)
      .post('/api/admin/uploads/image')
      .set(adminAuth())
      .attach('file', Buffer.from('img-data'), {
        filename: 'photo.jpg',
        contentType: 'image/jpeg'
      });

    expect(response.status).toBe(201);
    expect(response.body.ok).toBe(true);
    expect(response.body.media.type).toBe('image');
    expect(response.body.media.mime_type).toBe('image/jpeg');

    db.close();
    removeTempUploadsDir(uploadsDir);
  });

  it('valid video upload succeeds', async () => {
    const uploadsDir = createTempUploadsDir();
    const { app, db } = createTestApp({ env: { UPLOADS_DIR: uploadsDir } });

    const response = await request(app)
      .post('/api/admin/uploads/video')
      .set(adminAuth())
      .attach('file', Buffer.from('video-data'), {
        filename: 'clip.mp4',
        contentType: 'video/mp4'
      });

    expect(response.status).toBe(201);
    expect(response.body.ok).toBe(true);
    expect(response.body.media.type).toBe('video');
    expect(response.body.media.mime_type).toBe('video/mp4');

    db.close();
    removeTempUploadsDir(uploadsDir);
  });

  it('missing file rejected', async () => {
    const uploadsDir = createTempUploadsDir();
    const { app, db } = createTestApp({ env: { UPLOADS_DIR: uploadsDir } });

    const response = await request(app)
      .post('/api/admin/uploads/image')
      .set(adminAuth());

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ ok: false, error: 'File is required' });

    db.close();
    removeTempUploadsDir(uploadsDir);
  });

  it('invalid mime rejected', async () => {
    const uploadsDir = createTempUploadsDir();
    const { app, db } = createTestApp({ env: { UPLOADS_DIR: uploadsDir } });

    const response = await request(app)
      .post('/api/admin/uploads/image')
      .set(adminAuth())
      .attach('file', Buffer.from('plain-data'), {
        filename: 'doc.txt',
        contentType: 'text/plain'
      });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ ok: false, error: 'Invalid image mime type' });

    db.close();
    removeTempUploadsDir(uploadsDir);
  });

  it('oversized image rejected', async () => {
    const uploadsDir = createTempUploadsDir();
    const { app, db } = createTestApp({ env: { UPLOADS_DIR: uploadsDir } });

    const response = await request(app)
      .post('/api/admin/uploads/image')
      .set(adminAuth())
      .attach('file', Buffer.alloc(1024 * 1024 + 1, 1), {
        filename: 'too-big.jpg',
        contentType: 'image/jpeg'
      });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ ok: false, error: 'Image exceeds max size 1MB' });

    db.close();
    removeTempUploadsDir(uploadsDir);
  });

  it('oversized video rejected', async () => {
    const uploadsDir = createTempUploadsDir();
    const { app, db } = createTestApp({ env: { UPLOADS_DIR: uploadsDir } });

    const response = await request(app)
      .post('/api/admin/uploads/video')
      .set(adminAuth())
      .attach('file', Buffer.alloc(3 * 1024 * 1024 + 1, 1), {
        filename: 'too-big.mp4',
        contentType: 'video/mp4'
      });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ ok: false, error: 'Video exceeds max size 3MB' });

    db.close();
    removeTempUploadsDir(uploadsDir);
  });

  it('admin auth required', async () => {
    const uploadsDir = createTempUploadsDir();
    const { app, db } = createTestApp({ env: { UPLOADS_DIR: uploadsDir } });

    const response = await request(app)
      .post('/api/admin/uploads/image')
      .attach('file', Buffer.from('img-data'), {
        filename: 'photo.jpg',
        contentType: 'image/jpeg'
      });

    expect(response.status).toBe(401);
    expect(response.body).toEqual({ ok: false, error: 'Unauthorized' });

    db.close();
    removeTempUploadsDir(uploadsDir);
  });

  it('uploaded file metadata row inserted into DB', async () => {
    const uploadsDir = createTempUploadsDir();
    const { app, db } = createTestApp({ env: { UPLOADS_DIR: uploadsDir } });

    const response = await request(app)
      .post('/api/admin/uploads/image')
      .set(adminAuth())
      .attach('file', Buffer.from('img-data'), {
        filename: 'photo.png',
        contentType: 'image/png'
      });

    const row = db.prepare('SELECT * FROM media WHERE id = ?').get(response.body.media.id);

    expect(row).toBeTruthy();
    expect(row.mime_type).toBe('image/png');
    expect(row.original_name).toBe('photo.png');

    db.close();
    removeTempUploadsDir(uploadsDir);
  });

  it('returned URL/path matches expected format', async () => {
    const uploadsDir = createTempUploadsDir();
    const { app, db } = createTestApp({ env: { UPLOADS_DIR: uploadsDir } });

    const response = await request(app)
      .post('/api/admin/uploads/image')
      .set(adminAuth())
      .attach('file', Buffer.from('img-data'), {
        filename: 'photo.webp',
        contentType: 'image/webp'
      });

    expect(response.body.media.url).toMatch(/^\/uploads\/posts\/unassigned\/[a-f0-9-]+\.webp$/);

    const fetchUploaded = await request(app).get(response.body.media.url);
    expect(fetchUploaded.status).toBe(200);

    db.close();
    removeTempUploadsDir(uploadsDir);
  });

  it('uploads stored in post-specific or unassigned directory correctly', async () => {
    const uploadsDir = createTempUploadsDir();
    const { app, db } = createTestApp({ env: { UPLOADS_DIR: uploadsDir } });
    const postId = createPost(db, 'upload-post');

    const unassigned = await request(app)
      .post('/api/admin/uploads/image')
      .set(adminAuth())
      .attach('file', Buffer.from('img-data'), {
        filename: 'a.jpg',
        contentType: 'image/jpeg'
      });

    const assigned = await request(app)
      .post('/api/admin/uploads/image')
      .set(adminAuth())
      .field('postId', String(postId))
      .attach('file', Buffer.from('img-data-2'), {
        filename: 'b.jpg',
        contentType: 'image/jpeg'
      });

    const unassignedPath = path.join(uploadsDir, unassigned.body.media.url.replace('/uploads/', ''));
    const assignedPath = path.join(uploadsDir, assigned.body.media.url.replace('/uploads/', ''));

    expect(fs.existsSync(unassignedPath)).toBe(true);
    expect(fs.existsSync(assignedPath)).toBe(true);
    expect(unassigned.body.media.url).toContain('/uploads/posts/unassigned/');
    expect(assigned.body.media.url).toContain(`/uploads/posts/${postId}/`);

    db.close();
    removeTempUploadsDir(uploadsDir);
  });
});
