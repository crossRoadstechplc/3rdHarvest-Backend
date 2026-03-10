import { describe, expect, it } from 'vitest';
import { createAdminService } from './admin.service.js';

describe('admin service', () => {
  it('returns token payload data for valid password', () => {
    const service = createAdminService({
      adminPassword: 'correct',
      adminTokenTtlSeconds: 60,
      signAdminToken: () => 'token-123'
    });

    const result = service.login('correct');
    expect(result.token).toBe('token-123');
    expect(result.expiresAt).toBeTypeOf('number');
  });

  it('throws on invalid password', () => {
    const service = createAdminService({
      adminPassword: 'correct',
      adminTokenTtlSeconds: 60,
      signAdminToken: () => 'token-123'
    });

    expect(() => service.login('wrong')).toThrow('Invalid credentials');
  });
});
