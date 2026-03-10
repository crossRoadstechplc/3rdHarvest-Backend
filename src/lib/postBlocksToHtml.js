function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function sortBlocks(blocks = []) {
  return [...blocks].sort((a, b) => a.order - b.order);
}

function renderHeading(block) {
  const level = block.data.level;
  return `<h${level}>${escapeHtml(block.data.text)}</h${level}>`;
}

function renderParagraph(block) {
  return block.data.html;
}

function renderImage(block) {
  const alt = block.data.alt ? ` alt="${escapeHtml(block.data.alt)}"` : '';
  const caption = block.data.caption
    ? `<figcaption>${escapeHtml(block.data.caption)}</figcaption>`
    : '';
  return `<figure><img src="${escapeHtml(block.data.url)}"${alt}>${caption}</figure>`;
}

function renderVideo(block) {
  const caption = block.data.caption
    ? `<figcaption>${escapeHtml(block.data.caption)}</figcaption>`
    : '';
  return `<figure><video controls preload="metadata"><source src="${escapeHtml(block.data.url)}"></video>${caption}</figure>`;
}

function renderQuote(block) {
  const cite = block.data.cite ? `<cite>${escapeHtml(block.data.cite)}</cite>` : '';
  return `<blockquote><p>${escapeHtml(block.data.text)}</p>${cite}</blockquote>`;
}

function renderDivider() {
  return '<hr>';
}

function renderLinkCard(block) {
  const description = block.data.description
    ? `<span class="link-card-description">${escapeHtml(block.data.description)}</span>`
    : '';
  return `<a href="${escapeHtml(block.data.url)}" target="_blank" rel="noopener noreferrer" class="link-card"><span class="link-card-title">${escapeHtml(block.data.title)}</span>${description}</a>`;
}

function renderBlock(block) {
  switch (block.type) {
    case 'heading':
      return renderHeading(block);
    case 'paragraph':
      return renderParagraph(block);
    case 'image':
      return renderImage(block);
    case 'video':
      return renderVideo(block);
    case 'quote':
      return renderQuote(block);
    case 'divider':
      return renderDivider();
    case 'linkCard':
      return renderLinkCard(block);
    default:
      return '';
  }
}

export function renderBlocksToHtml(blocks = []) {
  return sortBlocks(blocks)
    .map((block) => renderBlock(block))
    .join('');
}
