import fs from 'fs';
import os from 'os';
import path from 'path';

export function createTempUploadsDir() {
  return fs.mkdtempSync(path.join(os.tmpdir(), '3rdharvest-uploads-'));
}

export function removeTempUploadsDir(dirPath) {
  fs.rmSync(dirPath, { recursive: true, force: true });
}
