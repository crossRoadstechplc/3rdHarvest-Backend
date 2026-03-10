import { describe, expect, it } from 'vitest';
import { loadEnv } from '../src/config/env.js';

describe('env config', () => {
  it('loads defaults', () => {
    const cfg = loadEnv({
      PORT: undefined,
      NODE_ENV: undefined,
      DATABASE_PATH: undefined,
      DB_PATH: undefined,
      ADMIN_TOKEN_TTL_SECONDS: undefined
    });

    expect(cfg.PORT).toBe(3001);
    expect(cfg.NODE_ENV).toBe('development');
    expect(cfg.DATABASE_PATH).toBe('./data/app.db');
    expect(cfg.ADMIN_TOKEN_TTL_SECONDS).toBe(7200);
  });

  it('accepts overrides', () => {
    const cfg = loadEnv({ PORT: '9999', DATABASE_PATH: ':memory:' });

    expect(cfg.PORT).toBe(9999);
    expect(cfg.DATABASE_PATH).toBe(':memory:');
  });
});
