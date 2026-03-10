import fs from 'fs';
import path from 'path';
import Database from 'better-sqlite3';
import { env } from '../config/env.js';
import { runMigrations } from './migrations.js';

let singletonDb;

function ensureDbDir(dbPath) {
  if (dbPath === ':memory:') {
    return;
  }

  const dir = path.dirname(dbPath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

export function createDb(options = {}) {
  const dbPath = options.dbPath ?? env.DATABASE_PATH;
  ensureDbDir(dbPath);

  const db = new Database(dbPath);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');

  runMigrations(db);
  return db;
}

export function getDb() {
  if (!singletonDb) {
    singletonDb = createDb();
  }

  return singletonDb;
}

export function closeDb() {
  if (singletonDb) {
    singletonDb.close();
    singletonDb = undefined;
  }
}
