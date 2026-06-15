import { describe, expect, it } from 'vitest';
import { createDb } from '../src/db/index.js';
import { runMigrations } from '../src/db/migrations.js';
import { createTestDb } from './helpers/testDb.js';

describe('db bootstrap', () => {
  it('creates all required tables', () => {
    const db = createDb({ dbPath: ':memory:' });

    const tableNames = db
      .prepare("SELECT name FROM sqlite_master WHERE type='table'")
      .all()
      .map((row) => row.name);

    expect(tableNames).toContain('users');
    expect(tableNames).not.toContain('verified_emails');
    expect(tableNames).toContain('authors');
    expect(tableNames).toContain('categories');
    expect(tableNames).toContain('tags');
    expect(tableNames).toContain('posts');
    expect(tableNames).toContain('post_tags');
    expect(tableNames).toContain('media');
    expect(tableNames).toContain('newsletter_subscriptions');
    expect(tableNames).toContain('newsletter_post_notifications');

    const postColumns = db.prepare('PRAGMA table_info(posts)').all().map((row) => row.name);
    expect(postColumns).toContain('content_blocks_json');
    expect(postColumns).toContain('content_html');
    expect(postColumns).toContain('content_text');
    expect(postColumns).toContain('content_type');
    expect(postColumns).toContain('document_url');
    expect(postColumns).toContain('external_url');

    db.close();
  });

  it('creates required indexes', () => {
    const db = createDb({ dbPath: ':memory:' });

    const indexNames = db
      .prepare("SELECT name FROM sqlite_master WHERE type='index'")
      .all()
      .map((row) => row.name);

    expect(indexNames).toContain('idx_posts_slug');
    expect(indexNames).toContain('idx_posts_status');
    expect(indexNames).toContain('idx_posts_published_at');
    expect(indexNames).toContain('idx_posts_category_id');
    expect(indexNames).toContain('idx_categories_slug');
    expect(indexNames).toContain('idx_tags_slug');
    expect(indexNames).toContain('idx_media_post_id');
    expect(indexNames).toContain('idx_media_uuid');
    expect(indexNames).toContain('idx_newsletter_subscriptions_email');
    expect(indexNames).toContain('idx_newsletter_post_notifications_post_id');

    db.close();
  });

  it('migrates existing posts table safely and creates media table', () => {
    const db = createTestDb();

    db.exec('DROP TABLE IF EXISTS posts;');
    db.exec(`
      CREATE TABLE posts (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        slug TEXT NOT NULL UNIQUE,
        content_html TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'draft'
      );
    `);
    db.prepare(`
      INSERT INTO posts (title, slug, content_html, status)
      VALUES ('Legacy Post', 'legacy-post', '<p>legacy</p>', 'draft')
    `).run();

    runMigrations(db);
    runMigrations(db);

    const postColumns = db.prepare('PRAGMA table_info(posts)').all().map((row) => row.name);
    const mediaExists = db
      .prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='media'")
      .get();

    expect(postColumns).toContain('content_blocks_json');
    expect(postColumns).toContain('content_html');
    expect(postColumns).toContain('content_text');
    expect(mediaExists).toBeTruthy();
    expect(db.prepare('SELECT COUNT(*) AS total FROM posts').get().total).toBe(1);
    expect(db.prepare('SELECT slug FROM posts WHERE slug = ?').get('legacy-post').slug).toBe('legacy-post');

    db.close();
  });

  it('initializes repeatedly without crashing', () => {
    const db = createDb({ dbPath: ':memory:' });

    runMigrations(db);
    runMigrations(db);

    const row = db.prepare('SELECT 1 AS ok').get();
    expect(row.ok).toBe(1);

    const userColumns = db.prepare('PRAGMA table_info(users)').all().map((row) => row.name);
    expect(userColumns).toContain('last_logged_in_at');

    db.close();
  });

  it('works with temp test db helper', () => {
    const db = createTestDb();
    const row = db.prepare('SELECT COUNT(*) AS total FROM users').get();

    expect(row.total).toBe(0);
    db.close();
  });
});
