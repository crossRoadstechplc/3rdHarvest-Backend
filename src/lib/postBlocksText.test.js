import { describe, expect, it } from 'vitest';
import { blocksToPlainText, htmlToPlainText } from './postBlocksText.js';

describe('post blocks plain text', () => {
  it('headings/paragraphs become text', () => {
    const text = blocksToPlainText([
      { id: 'p1', type: 'paragraph', order: 2, data: { html: '<p>Hello <strong>world</strong></p>' } },
      { id: 'h1', type: 'heading', order: 1, data: { text: 'Heading', level: 2 } }
    ]);

    expect(text).toContain('Heading');
    expect(text).toContain('Hello world');
  });

  it('quote text included', () => {
    const text = blocksToPlainText([
      { id: 'q1', type: 'quote', order: 1, data: { text: 'Quoted sentence', cite: 'Author' } }
    ]);

    expect(text).toContain('Quoted sentence');
    expect(text).toContain('Author');
  });

  it('linkCard title/description included', () => {
    const text = blocksToPlainText([
      {
        id: 'l1',
        type: 'linkCard',
        order: 1,
        data: { url: 'https://example.com', title: 'Resource title', description: 'Resource description' }
      }
    ]);

    expect(text).toContain('Resource title');
    expect(text).toContain('Resource description');
  });

  it('media captions included if present', () => {
    const text = blocksToPlainText([
      { id: 'i1', type: 'image', order: 1, data: { url: 'https://example.com/i.jpg', caption: 'Image cap' } },
      { id: 'v1', type: 'video', order: 2, data: { url: 'https://example.com/v.mp4', caption: 'Video cap' } }
    ]);

    expect(text).toContain('Image cap');
    expect(text).toContain('Video cap');
  });

  it('htmlToPlainText strips tags into readable text', () => {
    const text = htmlToPlainText('<h2>Title</h2><p>Body <strong>text</strong></p>');
    expect(text).toBe('TitleBody text');
  });
});
