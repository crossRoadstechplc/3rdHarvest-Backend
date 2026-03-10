import sanitizeHtml from 'sanitize-html';

const GENERATED_ALLOWED_TAGS = [
  'p',
  'br',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'strong',
  'em',
  'u',
  'ul',
  'ol',
  'li',
  'blockquote',
  'cite',
  'hr',
  'a',
  'img',
  'figure',
  'figcaption',
  'video',
  'source',
  'div',
  'span'
];

const GENERATED_ALLOWED_ATTRIBUTES = {
  a: ['href', 'title', 'target', 'rel', 'class'],
  img: ['src', 'alt', 'title', 'class'],
  video: ['controls', 'preload', 'class'],
  source: ['src', 'type', 'class'],
  div: ['class'],
  span: ['class'],
  '*': ['class']
};

const SANITIZER_OPTIONS = {
  allowedTags: GENERATED_ALLOWED_TAGS,
  allowedAttributes: GENERATED_ALLOWED_ATTRIBUTES,
  allowedSchemes: ['http', 'https', 'mailto'],
  allowedSchemesByTag: {
    img: ['http', 'https'],
    source: ['http', 'https'],
    video: ['http', 'https']
  },
  allowedSchemesAppliedToAttributes: ['href', 'src'],
  allowProtocolRelative: false
};

export function sanitizeGeneratedHtml(html) {
  if (typeof html !== 'string') {
    return '';
  }

  return sanitizeHtml(html, SANITIZER_OPTIONS).trim();
}
