import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { createDb } from '../src/db/index.js';

describe('app bootstrap', () => {
  it('can be imported and created without listen', () => {
    const db = createDb({ dbPath: ':memory:' });
    const app = createApp({
      db,
      env: {
        APP_ORIGIN: true,
        JWT_SECRET: 'test-secret',
        ADMIN_PASSWORD: 'admin-pass',
        DATABASE_PATH: ':memory:'
      },
      mailer: {
        async sendOTP() {}
      },
      generateOTP: () => '123456'
    });

    expect(app).toBeDefined();
    db.close();
  });
});
