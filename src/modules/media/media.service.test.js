import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { createDb } from '../../db/index.js';
import { createMediaRepository } from './media.repository.js';
import { createMediaService } from './media.service.js';
import {
  createTempUploadsDir,
  removeTempUploadsDir
} from '../../../tests/helpers/tempUploadsDir.js';

describe('media service', () => {
  it('stores file in unassigned folder and inserts media row', () => {
    const db = createDb({ dbPath: ':memory:' });
    const uploadsDir = createTempUploadsDir();
    const repository = createMediaRepository(db);
    const service = createMediaService(repository, { uploadsDir });

    const media = service.saveUploadedFile({
      expectedType: 'image',
      file: {
        originalname: 'photo.jpg',
        mimetype: 'image/jpeg',
        buffer: Buffer.from('abc'),
        size: 3
      }
    });

    const filePath = path.join(uploadsDir, media.url.replace('/uploads/', ''));
    const row = db.prepare('SELECT * FROM media WHERE id = ?').get(media.id);

    expect(fs.existsSync(filePath)).toBe(true);
    expect(row).toBeTruthy();
    expect(row.type).toBe('image');
    expect(media.url).toContain('/uploads/posts/unassigned/');

    db.close();
    removeTempUploadsDir(uploadsDir);
  });

  it('stores file in post-specific folder when postId is provided', () => {
    const db = createDb({ dbPath: ':memory:' });
    const uploadsDir = createTempUploadsDir();
    const repository = createMediaRepository(db);
    const service = createMediaService(repository, { uploadsDir });

    db.prepare(`
      INSERT INTO posts (title, slug, content_html, status)
      VALUES ('P', 'post-for-media-service', '<p>x</p>', 'draft')
    `).run();
    const postId = db.prepare('SELECT id FROM posts WHERE slug = ?').get('post-for-media-service').id;

    const media = service.saveUploadedFile({
      expectedType: 'video',
      postId,
      file: {
        originalname: 'clip.mp4',
        mimetype: 'video/mp4',
        buffer: Buffer.from('abc123'),
        size: 6
      }
    });

    const filePath = path.join(uploadsDir, media.url.replace('/uploads/', ''));
    expect(media.url).toContain(`/uploads/posts/${postId}/`);
    expect(fs.existsSync(filePath)).toBe(true);

    db.close();
    removeTempUploadsDir(uploadsDir);
  });

  it('rejects invalid mime type for expected media type', () => {
    const db = createDb({ dbPath: ':memory:' });
    const uploadsDir = createTempUploadsDir();
    const repository = createMediaRepository(db);
    const service = createMediaService(repository, { uploadsDir });

    expect(() =>
      service.saveUploadedFile({
        expectedType: 'image',
        file: {
          originalname: 'bad.mp4',
          mimetype: 'video/mp4',
          buffer: Buffer.from('abc'),
          size: 3
        }
      })
    ).toThrow('Invalid image mime type');

    db.close();
    removeTempUploadsDir(uploadsDir);
  });
});
