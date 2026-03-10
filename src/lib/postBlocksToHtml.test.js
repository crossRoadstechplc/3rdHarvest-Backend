import { describe, expect, it } from 'vitest';
import { renderBlocksToHtml } from './postBlocksToHtml.js';

describe('renderBlocksToHtml', () => {
  it('heading renders correct tag level', () => {
    const html = renderBlocksToHtml([
      { id: 'h1', type: 'heading', order: 1, data: { text: 'Hello', level: 3 } }
    ]);
    expect(html).toContain('<h3>Hello</h3>');
  });

  it('paragraph HTML is included before sanitization', () => {
    const html = renderBlocksToHtml([
      { id: 'p1', type: 'paragraph', order: 1, data: { html: '<p><strong>Raw</strong></p>' } }
    ]);
    expect(html).toContain('<p><strong>Raw</strong></p>');
  });

  it('image renders figure/img/figcaption', () => {
    const html = renderBlocksToHtml([
      {
        id: 'i1',
        type: 'image',
        order: 1,
        data: { url: 'https://example.com/a.jpg', alt: 'A', caption: 'Caption' }
      }
    ]);

    expect(html).toContain('<figure>');
    expect(html).toContain('<img src="https://example.com/a.jpg" alt="A">');
    expect(html).toContain('<figcaption>Caption</figcaption>');
  });

  it('video renders video block', () => {
    const html = renderBlocksToHtml([
      {
        id: 'v1',
        type: 'video',
        order: 1,
        data: { url: 'https://example.com/a.mp4', caption: 'Video Caption' }
      }
    ]);

    expect(html).toContain('<video controls preload="metadata">');
    expect(html).toContain('<source src="https://example.com/a.mp4">');
    expect(html).toContain('<figcaption>Video Caption</figcaption>');
  });

  it('quote renders blockquote/cite', () => {
    const html = renderBlocksToHtml([
      { id: 'q1', type: 'quote', order: 1, data: { text: 'Quoted', cite: 'Author' } }
    ]);

    expect(html).toContain('<blockquote>');
    expect(html).toContain('<p>Quoted</p>');
    expect(html).toContain('<cite>Author</cite>');
  });

  it('divider renders hr', () => {
    const html = renderBlocksToHtml([{ id: 'd1', type: 'divider', order: 1, data: {} }]);
    expect(html).toContain('<hr>');
  });

  it('linkCard renders anchor/title/description', () => {
    const html = renderBlocksToHtml([
      {
        id: 'l1',
        type: 'linkCard',
        order: 1,
        data: { url: 'https://example.com', title: 'Example', description: 'Desc' }
      }
    ]);

    expect(html).toContain('<a href="https://example.com"');
    expect(html).toContain('class="link-card-title">Example</span>');
    expect(html).toContain('class="link-card-description">Desc</span>');
  });
});
