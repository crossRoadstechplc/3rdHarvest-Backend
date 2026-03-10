import { describe, expect, it } from 'vitest';
import { createDb } from '../../db/index.js';
import { createMediaRepository } from './media.repository.js';

describe('media repository', () => {
  it('inserts and lists media rows', () => {
    const db = createDb({ dbPath: ':memory:' });
    const repository = createMediaRepository(db);

    db.prepare(`
      INSERT INTO posts (title, slug, content_html, status)
      VALUES ('Post A', 'post-a', '<p>ok</p>', 'draft')
    `).run();
    const postId = db.prepare('SELECT id FROM posts WHERE slug = ?').get('post-a').id;

    const inserted = repository.createMedia({
      post_id: postId,
      uuid: 'media-uuid-1',
      type: 'image',
      original_name: 'photo.jpg',
      stored_name: 'stored-photo.jpg',
      mime_type: 'image/jpeg',
      size_bytes: 1024,
      url: '/uploads/stored-photo.jpg'
    });

    const list = repository.listMediaByPostId(postId);
    const count = db.prepare('SELECT COUNT(*) AS total FROM media').get();

    expect(inserted.id).toBeGreaterThan(0);
    expect(inserted.uuid).toBe('media-uuid-1');
    expect(inserted.type).toBe('image');
    expect(count.total).toBe(1);
    expect(list).toHaveLength(1);
    expect(list[0].uuid).toBe('media-uuid-1');

    db.close();
  });

  it('lists media by post id', () => {
    const db = createDb({ dbPath: ':memory:' });
    const repository = createMediaRepository(db);

    db.prepare(`
      INSERT INTO posts (title, slug, content_html, status)
      VALUES ('Post 1', 'post-1', '<p>ok</p>', 'draft')
    `).run();
    db.prepare(`
      INSERT INTO posts (title, slug, content_html, status)
      VALUES ('Post 2', 'post-2', '<p>ok</p>', 'draft')
    `).run();

    const postOneId = db.prepare('SELECT id FROM posts WHERE slug = ?').get('post-1').id;
    const postTwoId = db.prepare('SELECT id FROM posts WHERE slug = ?').get('post-2').id;

    repository.createMedia({
      post_id: postOneId,
      uuid: 'media-post-1',
      type: 'image',
      stored_name: 'post1.jpg',
      url: '/uploads/post1.jpg'
    });
    repository.createMedia({
      post_id: postTwoId,
      uuid: 'media-post-2',
      type: 'video',
      stored_name: 'post2.mp4',
      url: '/uploads/post2.mp4'
    });

    const postOneMedia = repository.listMediaByPostId(postOneId);
    const postTwoMedia = repository.listMediaByPostId(postTwoId);

    expect(postOneMedia).toHaveLength(1);
    expect(postOneMedia[0].uuid).toBe('media-post-1');
    expect(postTwoMedia).toHaveLength(1);
    expect(postTwoMedia[0].uuid).toBe('media-post-2');

    db.close();
  });
});
