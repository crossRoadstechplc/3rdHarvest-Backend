import fs from 'fs';
import os from 'os';
import path from 'path';
import { createDb } from '../../src/db/index.js';

export function createTestDb() {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), '3rdharvest-test-'));
  const dbPath = path.join(tempDir, 'test.sqlite');
  const db = createDb({ dbPath });

  const originalClose = db.close.bind(db);
  db.close = () => {
    originalClose();
    fs.rmSync(tempDir, { recursive: true, force: true });
  };

  return db;
}
