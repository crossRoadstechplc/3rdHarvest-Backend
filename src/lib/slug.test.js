import { describe, expect, it } from 'vitest';
import { validateSlug, normalizeSlug } from './slug.js';

describe('slug utilities', () => {
  it('slug validator accepts good slugs', () => {
    expect(validateSlug('hello-world')).toBe(true);
    expect(validateSlug('abc-123')).toBe(true);
    expect(validateSlug('a1')).toBe(true);
  });

  it('slug validator rejects bad slugs', () => {
    expect(validateSlug('Hello-World')).toBe(false);
    expect(validateSlug('hello_world')).toBe(false);
    expect(validateSlug('hello world')).toBe(false);
    expect(validateSlug('-start')).toBe(false);
    expect(validateSlug('end-')).toBe(false);
    expect(validateSlug('double--dash')).toBe(false);
  });

  it('normalizeSlug creates URL-safe slug', () => {
    expect(normalizeSlug('  Hello World!  ')).toBe('hello-world');
    expect(normalizeSlug('A__B C')).toBe('ab-c');
  });
});
