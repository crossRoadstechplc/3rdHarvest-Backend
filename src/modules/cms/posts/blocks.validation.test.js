import { describe, expect, it } from 'vitest';
import { validatePostBlocks } from './blocks.validation.js';

function makeBase(type, data, order = 1, id = `${type}-${order}`) {
  return { id, type, order, data };
}

describe('post blocks validation', () => {
  it('valid heading block passes', () => {
    const blocks = [makeBase('heading', { text: 'Title', level: 2 })];
    expect(validatePostBlocks(blocks)).toHaveLength(1);
  });

  it('valid paragraph block passes', () => {
    const blocks = [makeBase('paragraph', { html: '<p>Hello</p>' })];
    expect(validatePostBlocks(blocks)).toHaveLength(1);
  });

  it('valid image/video/quote/divider/linkCard blocks pass', () => {
    const blocks = [
      makeBase('image', { url: 'https://example.com/image.jpg', alt: 'a', caption: 'cap' }, 1, 'image-1'),
      makeBase('video', { url: 'https://example.com/video.mp4', caption: 'v-cap' }, 2, 'video-2'),
      makeBase('quote', { text: 'Quote text', cite: 'Source' }, 3, 'quote-3'),
      makeBase('divider', {}, 4, 'divider-4'),
      makeBase(
        'linkCard',
        { url: '/uploads/reference.pdf', title: 'Resource', description: 'Read this' },
        5,
        'link-5'
      )
    ];

    expect(validatePostBlocks(blocks)).toHaveLength(5);
  });

  it('unknown block type rejected', () => {
    const blocks = [makeBase('unknown', { anything: true })];
    expect(() => validatePostBlocks(blocks)).toThrow();
  });

  it('malformed block data rejected', () => {
    const blocks = [makeBase('heading', { text: '', level: 9 })];
    expect(() => validatePostBlocks(blocks)).toThrow();
  });

  it('duplicate block ids rejected', () => {
    const blocks = [
      makeBase('paragraph', { html: '<p>One</p>' }, 1, 'dup'),
      makeBase('paragraph', { html: '<p>Two</p>' }, 2, 'dup')
    ];
    expect(() => validatePostBlocks(blocks)).toThrow(/Duplicate block id/);
  });
});
