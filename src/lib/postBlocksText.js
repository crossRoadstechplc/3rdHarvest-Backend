import sanitizeHtml from 'sanitize-html';

function normalizeText(value) {
  return String(value ?? '')
    .replace(/\u00a0/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function htmlFragmentToText(html) {
  const stripped = sanitizeHtml(String(html ?? ''), {
    allowedTags: [],
    allowedAttributes: {}
  });
  return normalizeText(stripped);
}

function sortBlocks(blocks = []) {
  return [...blocks].sort((a, b) => a.order - b.order);
}

function blockText(block) {
  switch (block.type) {
    case 'heading':
      return normalizeText(block.data.text);
    case 'paragraph':
      return htmlFragmentToText(block.data.html);
    case 'quote': {
      const base = normalizeText(block.data.text);
      const cite = normalizeText(block.data.cite ?? '');
      return cite ? `${base} ${cite}` : base;
    }
    case 'image':
      return normalizeText(block.data.caption ?? '');
    case 'video':
      return normalizeText(block.data.caption ?? '');
    case 'linkCard': {
      const title = normalizeText(block.data.title);
      const description = normalizeText(block.data.description ?? '');
      return description ? `${title} ${description}` : title;
    }
    case 'divider':
      return '';
    default:
      return '';
  }
}

export function blocksToPlainText(blocks = []) {
  return sortBlocks(blocks)
    .map((block) => blockText(block))
    .filter(Boolean)
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function htmlToPlainText(html) {
  return htmlFragmentToText(html);
}
