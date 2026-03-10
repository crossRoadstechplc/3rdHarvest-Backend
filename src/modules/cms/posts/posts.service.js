import { validateSlug } from '../../../lib/slug.js';
import { validatePostBlocks } from './blocks.validation.js';
import { renderBlocksToHtml } from '../../../lib/postBlocksToHtml.js';
import { sanitizeGeneratedHtml } from '../../../lib/htmlSanitizer.js';
import { blocksToPlainText, htmlToPlainText } from '../../../lib/postBlocksText.js';

const ALLOWED_STATUSES = ['draft', 'published', 'archived', 'scheduled'];
const ALLOWED_CONTENT_TYPES = ['insight', 'publication', 'update'];

function validationError(message) {
  const error = new Error(message);
  error.statusCode = 400;
  error.publicMessage = message;
  return error;
}

function conflictError(message) {
  const error = new Error(message);
  error.statusCode = 409;
  error.publicMessage = message;
  return error;
}

function normalizeNullable(value) {
  if (value === undefined || value === null || value === '') {
    return null;
  }

  return value;
}

function normalizeTagIds(tagIds = []) {
  if (!Array.isArray(tagIds)) {
    return [];
  }

  return [...new Set(tagIds.map((id) => Number(id)).filter((id) => Number.isInteger(id) && id > 0))];
}

function normalizeContent(input) {
  if (Array.isArray(input.content_blocks_json) && input.content_blocks_json.length > 0) {
    const blocks = validatePostBlocks(input.content_blocks_json);
    const renderedHtml = renderBlocksToHtml(blocks);
    const sanitizedHtml = sanitizeGeneratedHtml(renderedHtml);
    const plainText = blocksToPlainText(blocks) || htmlToPlainText(sanitizedHtml);

    if (!sanitizedHtml || plainText.length === 0) {
      throw validationError('content_blocks_json must produce meaningful content');
    }

    return {
      content_blocks_json: JSON.stringify(blocks),
      content_html: sanitizedHtml,
      content_text: plainText
    };
  }

  const legacyHtml = normalizeNullable(input.content_html);
  if (!legacyHtml) {
    throw validationError('content_blocks_json is required (or provide legacy content_html)');
  }

  const sanitizedHtml = sanitizeGeneratedHtml(legacyHtml);
  const plainText = htmlToPlainText(sanitizedHtml);
  if (!sanitizedHtml || plainText.length === 0) {
    throw validationError('content_html must be meaningful');
  }

  return {
    content_blocks_json: null,
    content_html: sanitizedHtml,
    content_text: plainText
  };
}

function normalizeBasePayload(input) {
  const status = input.status ?? 'draft';
  if (!ALLOWED_STATUSES.includes(status)) {
    throw validationError('Invalid status');
  }

  if (!input.title || typeof input.title !== 'string' || input.title.trim().length === 0) {
    throw validationError('Title is required');
  }

  if (!input.slug || !validateSlug(input.slug)) {
    throw validationError('Slug must contain only lowercase letters, numbers, and hyphens');
  }

  const contentType = input.content_type ?? 'insight';
  if (!ALLOWED_CONTENT_TYPES.includes(contentType)) {
    throw validationError('Invalid content_type');
  }

  let publishedAt = normalizeNullable(input.published_at);
  if (status === 'published' && !publishedAt) {
    publishedAt = new Date().toISOString();
  }

  return {
    title: input.title.trim(),
    slug: input.slug,
    content_type: contentType,
    excerpt: normalizeNullable(input.excerpt),
    ...normalizeContent(input),
    document_url: normalizeNullable(input.document_url),
    external_url: normalizeNullable(input.external_url),
    featured_image_url: normalizeNullable(input.featured_image_url),
    featured_image_alt: normalizeNullable(input.featured_image_alt),
    status,
    category_id: normalizeNullable(input.category_id),
    author_id: normalizeNullable(input.author_id),
    seo_title: normalizeNullable(input.seo_title),
    seo_description: normalizeNullable(input.seo_description),
    og_image_url: normalizeNullable(input.og_image_url),
    is_featured: Boolean(input.is_featured),
    allow_comments: Boolean(input.allow_comments),
    published_at: publishedAt,
    tag_ids: normalizeTagIds(input.tag_ids)
  };
}

function mapSqliteError(error) {
  if (error?.code === 'SQLITE_CONSTRAINT_UNIQUE') {
    const message = String(error.message ?? '');
    if (message.includes('posts.slug')) {
      return conflictError('Post slug already exists');
    }
  }

  return error;
}

export function createPostsService(repository, options = {}) {
  const { onPostPublished } = options;

  function triggerPublishedNotification(post) {
    if (!onPostPublished || !post || post.status !== 'published') {
      return;
    }

    Promise.resolve(onPostPublished(post)).catch(() => {
      // Keep post create/update success independent from email delivery.
    });
  }

  return {
    listAdminPosts(filters) {
      return repository.listAdminPosts(filters);
    },
    getAdminPostById(id) {
      return repository.getAdminPostById(id);
    },
    createPost(input) {
      try {
        const normalized = normalizeBasePayload(input);
        const created = repository.createPost(normalized);
        triggerPublishedNotification(created);
        return created;
      } catch (error) {
        throw mapSqliteError(error);
      }
    },
    updatePost(id, input) {
      try {
        const before = repository.getAdminPostById(id);
        const normalized = normalizeBasePayload(input);
        const updated = repository.updatePost(id, normalized);
        if (
          updated &&
          updated.status === 'published' &&
          (!before || before.status !== 'published')
        ) {
          triggerPublishedNotification(updated);
        }
        return updated;
      } catch (error) {
        throw mapSqliteError(error);
      }
    },
    deletePost(id) {
      repository.deletePost(id);
    },
    listPublicPosts(filters) {
      return repository.listPublicPosts(filters);
    },
    getPublicPostBySlug(slug) {
      return repository.getPublicPostBySlug(slug);
    }
  };
}
