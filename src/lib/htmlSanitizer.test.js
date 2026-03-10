import { describe, expect, it } from 'vitest';
import { sanitizeGeneratedHtml } from './htmlSanitizer.js';

describe('sanitizeGeneratedHtml', () => {
  it('script tags removed', () => {
    const dirty = '<h2>Title</h2><script>alert(1)</script><p>Body</p>';
    const clean = sanitizeGeneratedHtml(dirty);

    expect(clean).toContain('<h2>Title</h2>');
    expect(clean).toContain('<p>Body</p>');
    expect(clean.includes('<script')).toBe(false);
  });

  it('unsafe attrs removed', () => {
    const dirty =
      '<a href="javascript:alert(1)" onclick="evil()" class="x">Click</a>' +
      '<img src="https://example.com/a.jpg" onerror="bad()" class="img">';

    const clean = sanitizeGeneratedHtml(dirty);

    expect(clean.includes('onclick')).toBe(false);
    expect(clean.includes('onerror')).toBe(false);
    expect(clean.includes('javascript:')).toBe(false);
    expect(clean).toContain('class="x"');
    expect(clean).toContain('class="img"');
  });

  it('final HTML contains only allowed tags/attrs', () => {
    const dirty = `
      <iframe src="https://example.com"></iframe>
      <embed src="https://example.com/x.swf" />
      <figure><img src="https://example.com/a.jpg" alt="A"></figure>
      <blockquote><cite>Source</cite></blockquote>
    `;
    const clean = sanitizeGeneratedHtml(dirty);

    expect(clean.includes('<iframe')).toBe(false);
    expect(clean.includes('<embed')).toBe(false);
    expect(clean).toContain('<figure>');
    expect(clean).toContain('<img src="https://example.com/a.jpg" alt="A"');
    expect(clean).toContain('<blockquote>');
    expect(clean).toContain('<cite>Source</cite>');
  });
});
