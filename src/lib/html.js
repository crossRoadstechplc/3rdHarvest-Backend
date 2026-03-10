import sanitizeHtml from 'sanitize-html';

const ALLOWED_TAGS = [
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
  'a',
  'img'
];

const ALLOWED_ATTRIBUTES = {
  a: ['href', 'title', 'target', 'rel'],
  img: ['src', 'alt', 'title'],
  '*': []
};

const SANITIZE_OPTIONS = {
  allowedTags: ALLOWED_TAGS,
  allowedAttributes: ALLOWED_ATTRIBUTES,
  allowedSchemes: ['http', 'https', 'mailto'],
  allowedSchemesByTag: {
    img: ['http', 'https']
  },
  allowedSchemesAppliedToAttributes: ['href', 'src'],
  allowProtocolRelative: false
};

export function sanitizePostHtml(html) {
  if (typeof html !== 'string') {
    return '';
  }

  return sanitizeHtml(html, SANITIZE_OPTIONS).trim();
}

export function htmlToText(html) {
  const sanitized = sanitizePostHtml(html);
  if (!sanitized) {
    return '';
  }

  const text = sanitizeHtml(sanitized, {
    allowedTags: [],
    allowedAttributes: {}
  });

  return text
    .replace(/\u00a0/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function isMeaningfulHtml(html) {
  if (typeof html !== 'string' || html.trim().length === 0) {
    return false;
  }

  const sanitized = sanitizePostHtml(html);
  if (!sanitized) {
    return false;
  }

  return htmlToText(sanitized).length > 0;
}
