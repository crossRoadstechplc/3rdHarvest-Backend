import { describe, expect, it } from 'vitest';
import { sanitizePostHtml, isMeaningfulHtml, htmlToText } from './html.js';

describe('html utilities', () => {
  it('sanitize removes script tags', () => {
    const dirty = '<p>Hello</p><script>alert(1)</script>';
    const clean = sanitizePostHtml(dirty);

    expect(clean).toBe('<p>Hello</p>');
    expect(clean.includes('<script')).toBe(false);
  });

  it('sanitize removes onclick and unsafe attrs', () => {
    const dirty = '<a href="javascript:alert(1)" onclick="evil()" title="x">Click</a><img src="https://x.com/a.jpg" onerror="evil()" alt="img">';
    const clean = sanitizePostHtml(dirty);

    expect(clean.includes('onclick')).toBe(false);
    expect(clean.includes('onerror')).toBe(false);
    expect(clean.includes('javascript:')).toBe(false);
    expect(clean.includes('<a')).toBe(true);
    expect(clean.includes('<img')).toBe(true);
  });

  it('meaningful HTML check works', () => {
    expect(isMeaningfulHtml('')).toBe(false);
    expect(isMeaningfulHtml('   ')).toBe(false);
    expect(isMeaningfulHtml('<p></p>')).toBe(false);
    expect(isMeaningfulHtml('<p><br></p>')).toBe(false);
    expect(isMeaningfulHtml('<p>Real content</p>')).toBe(true);
  });

  it('htmlToText produces text', () => {
    const text = htmlToText('<h2>Title</h2><p>Hello <strong>world</strong>.</p>');
    expect(text).toContain('Title');
    expect(text).toContain('Hello world.');
  });
});
