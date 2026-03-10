import { describe, expect, it } from 'vitest';
import { uploadBodySchema } from './media.validation.js';

describe('media upload validation', () => {
  it('accepts missing postId', () => {
    const parsed = uploadBodySchema.parse({});
    expect(parsed.postId).toBeUndefined();
  });

  it('accepts valid numeric postId', () => {
    const parsed = uploadBodySchema.parse({ postId: '12' });
    expect(parsed.postId).toBe(12);
  });

  it('rejects invalid postId', () => {
    expect(() => uploadBodySchema.parse({ postId: 'abc' })).toThrow();
    expect(() => uploadBodySchema.parse({ postId: '-1' })).toThrow();
  });
});
