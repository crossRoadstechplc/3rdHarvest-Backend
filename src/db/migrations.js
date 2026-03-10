import { schemaSql } from './schema.js';

const verifiedEmailColumns = ['email', 'first_verified_at', 'last_verified_at', 'verify_count'];

function tableExists(db, tableName) {
  const row = db
    .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = ?")
    .get(tableName);
  return Boolean(row);
}

function getTableColumns(db, tableName) {
  return db.prepare(`PRAGMA table_info(${tableName})`).all().map((column) => column.name);
}

function migrateLegacyVerifiedEmailsTable(db) {
  if (!tableExists(db, 'verified_emails')) {
    return;
  }

  const columns = getTableColumns(db, 'verified_emails');
  const hasRequiredShape = verifiedEmailColumns.every((column) => columns.includes(column));

  if (hasRequiredShape) {
    return;
  }

  const hasCreatedAt = columns.includes('created_at');

  db.exec('ALTER TABLE verified_emails RENAME TO verified_emails_legacy;');

  db.exec(`
    CREATE TABLE verified_emails (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL UNIQUE,
      first_verified_at TEXT NOT NULL,
      last_verified_at TEXT NOT NULL,
      verify_count INTEGER NOT NULL DEFAULT 1
    );
  `);

  if (hasCreatedAt) {
    db.exec(`
      INSERT INTO verified_emails (email, first_verified_at, last_verified_at, verify_count)
      SELECT email, created_at, created_at, 1
      FROM verified_emails_legacy;
    `);
  } else {
    db.exec(`
      INSERT INTO verified_emails (email, first_verified_at, last_verified_at, verify_count)
      SELECT email, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 1
      FROM verified_emails_legacy;
    `);
  }

  db.exec('DROP TABLE verified_emails_legacy;');
}

function addColumnIfMissing(db, tableName, columnName, definitionSql) {
  const columns = getTableColumns(db, tableName);
  if (columns.includes(columnName)) {
    return;
  }

  db.exec(`ALTER TABLE ${tableName} ADD COLUMN ${columnName} ${definitionSql};`);
}

function migrateLegacyPostsTable(db) {
  if (!tableExists(db, 'posts')) {
    return;
  }

  addColumnIfMissing(db, 'posts', 'excerpt', 'TEXT');
  addColumnIfMissing(db, 'posts', 'content_blocks_json', 'TEXT');
  addColumnIfMissing(db, 'posts', 'content_html', "TEXT NOT NULL DEFAULT ''");
  addColumnIfMissing(db, 'posts', 'content_text', 'TEXT');
  addColumnIfMissing(db, 'posts', 'content_type', "TEXT NOT NULL DEFAULT 'insight'");
  addColumnIfMissing(db, 'posts', 'document_url', 'TEXT');
  addColumnIfMissing(db, 'posts', 'external_url', 'TEXT');
  addColumnIfMissing(db, 'posts', 'featured_image_url', 'TEXT');
  addColumnIfMissing(db, 'posts', 'featured_image_alt', 'TEXT');
  addColumnIfMissing(db, 'posts', 'category_id', 'INTEGER');
  addColumnIfMissing(db, 'posts', 'author_id', 'INTEGER');
  addColumnIfMissing(db, 'posts', 'seo_title', 'TEXT');
  addColumnIfMissing(db, 'posts', 'seo_description', 'TEXT');
  addColumnIfMissing(db, 'posts', 'og_image_url', 'TEXT');
  addColumnIfMissing(db, 'posts', 'is_featured', 'INTEGER NOT NULL DEFAULT 0');
  addColumnIfMissing(db, 'posts', 'allow_comments', 'INTEGER NOT NULL DEFAULT 0');
  addColumnIfMissing(db, 'posts', 'published_at', 'TEXT');
  addColumnIfMissing(db, 'posts', 'created_at', 'TEXT');
  addColumnIfMissing(db, 'posts', 'updated_at', 'TEXT');

  db.exec(`
    UPDATE posts
    SET created_at = COALESCE(created_at, CURRENT_TIMESTAMP),
        updated_at = COALESCE(updated_at, CURRENT_TIMESTAMP)
    WHERE created_at IS NULL OR updated_at IS NULL;
  `);
}

function migrateMediaTable(db) {
  if (!tableExists(db, 'media')) {
    return;
  }

  addColumnIfMissing(db, 'media', 'post_id', 'INTEGER');
  addColumnIfMissing(db, 'media', 'uuid', 'TEXT');
  addColumnIfMissing(db, 'media', 'type', 'TEXT');
  addColumnIfMissing(db, 'media', 'original_name', 'TEXT');
  addColumnIfMissing(db, 'media', 'stored_name', 'TEXT');
  addColumnIfMissing(db, 'media', 'mime_type', 'TEXT');
  addColumnIfMissing(db, 'media', 'size_bytes', 'INTEGER');
  addColumnIfMissing(db, 'media', 'url', 'TEXT');
  addColumnIfMissing(db, 'media', 'created_at', 'TEXT');
}

function migrateNewsletterTable(db) {
  if (!tableExists(db, 'newsletter_subscriptions')) {
    return;
  }

  addColumnIfMissing(db, 'newsletter_subscriptions', 'status', "TEXT NOT NULL DEFAULT 'subscribed'");
  addColumnIfMissing(db, 'newsletter_subscriptions', 'source', 'TEXT');
  addColumnIfMissing(db, 'newsletter_subscriptions', 'subscribed_at', 'TEXT');
  addColumnIfMissing(db, 'newsletter_subscriptions', 'unsubscribed_at', 'TEXT');

  db.exec(`
    UPDATE newsletter_subscriptions
    SET status = COALESCE(status, 'subscribed')
    WHERE status NOT IN ('subscribed', 'unsubscribed') OR status IS NULL;
  `);

  db.exec(`
    UPDATE newsletter_subscriptions
    SET subscribed_at = COALESCE(subscribed_at, CURRENT_TIMESTAMP)
    WHERE subscribed_at IS NULL;
  `);
}

function migrateNewsletterPostNotificationsTable(db) {
  if (!tableExists(db, 'newsletter_post_notifications')) {
    return;
  }

  addColumnIfMissing(db, 'newsletter_post_notifications', 'post_id', 'INTEGER');
  addColumnIfMissing(db, 'newsletter_post_notifications', 'email', 'TEXT');
  addColumnIfMissing(db, 'newsletter_post_notifications', 'sent_at', 'TEXT');

  db.exec(`
    UPDATE newsletter_post_notifications
    SET sent_at = COALESCE(sent_at, CURRENT_TIMESTAMP)
    WHERE sent_at IS NULL;
  `);
}

export function runMigrations(db) {
  const migrate = db.transaction(() => {
    migrateLegacyVerifiedEmailsTable(db);
    migrateLegacyPostsTable(db);
    migrateMediaTable(db);
    migrateNewsletterTable(db);
    migrateNewsletterPostNotificationsTable(db);
    db.exec(schemaSql);
  });

  migrate();
}
