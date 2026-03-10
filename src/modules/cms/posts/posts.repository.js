function buildAdminWhere(filters, params) {
  const where = [];

  if (filters.status) {
    where.push('p.status = @status');
    params.status = filters.status;
  }

  if (filters.content_type) {
    where.push('p.content_type = @content_type');
    params.content_type = filters.content_type;
  }

  if (filters.category_id) {
    where.push('p.category_id = @category_id');
    params.category_id = filters.category_id;
  }

  if (filters.author_id) {
    where.push('p.author_id = @author_id');
    params.author_id = filters.author_id;
  }

  if (filters.search) {
    where.push('(p.title LIKE @search OR p.excerpt LIKE @search OR p.content_text LIKE @search)');
    params.search = `%${filters.search}%`;
  }

  return where.length ? `WHERE ${where.join(' AND ')}` : '';
}

function buildPublicWhere(filters, params) {
  const where = ["p.status = 'published'", 'p.published_at IS NOT NULL'];

  if (filters.category) {
    where.push('c.slug = @category');
    params.category = filters.category;
  }

  if (filters.tag) {
    where.push(
      'EXISTS (SELECT 1 FROM post_tags pt2 JOIN tags t2 ON t2.id = pt2.tag_id WHERE pt2.post_id = p.id AND t2.slug = @tag)'
    );
    params.tag = filters.tag;
  }

  if (filters.search) {
    where.push('(p.title LIKE @search OR p.excerpt LIKE @search OR p.content_text LIKE @search)');
    params.search = `%${filters.search}%`;
  }

  if (filters.featured === 'true') {
    where.push('p.is_featured = 1');
  }

  if (filters.featured === 'false') {
    where.push('p.is_featured = 0');
  }

  if (filters.content_type) {
    where.push('p.content_type = @content_type');
    params.content_type = filters.content_type;
  }

  return `WHERE ${where.join(' AND ')}`;
}

function parseBlocksJson(raw) {
  if (typeof raw !== 'string' || raw.trim().length === 0) {
    return null;
  }

  try {
    return JSON.parse(raw);
  } catch {
    return raw;
  }
}

export function createPostsRepository(db) {
  const getPostTagsStmt = db.prepare(`
    SELECT t.id, t.name, t.slug
    FROM post_tags pt
    JOIN tags t ON t.id = pt.tag_id
    WHERE pt.post_id = ?
    ORDER BY t.name ASC
  `);

  const getPostByIdBaseStmt = db.prepare(`
    SELECT
      p.*,
      c.id AS category_ref_id,
      c.name AS category_name,
      c.slug AS category_slug,
      a.id AS author_ref_id,
      a.name AS author_name,
      a.slug AS author_slug
    FROM posts p
    LEFT JOIN categories c ON c.id = p.category_id
    LEFT JOIN authors a ON a.id = p.author_id
    WHERE p.id = ?
  `);

  const getPublishedPostBySlugBaseStmt = db.prepare(`
    SELECT
      p.*,
      c.id AS category_ref_id,
      c.name AS category_name,
      c.slug AS category_slug,
      a.id AS author_ref_id,
      a.name AS author_name,
      a.slug AS author_slug
    FROM posts p
    LEFT JOIN categories c ON c.id = p.category_id
    LEFT JOIN authors a ON a.id = p.author_id
    WHERE p.slug = ?
      AND p.status = 'published'
      AND p.published_at IS NOT NULL
  `);

  const createPostStmt = db.prepare(`
    INSERT INTO posts (
      title, slug, content_type, excerpt, content_blocks_json, content_html, content_text,
      document_url, external_url,
      featured_image_url, featured_image_alt, status,
      category_id, author_id, seo_title, seo_description,
      og_image_url, is_featured, allow_comments, published_at
    ) VALUES (
      @title, @slug, @content_type, @excerpt, @content_blocks_json, @content_html, @content_text,
      @document_url, @external_url,
      @featured_image_url, @featured_image_alt, @status,
      @category_id, @author_id, @seo_title, @seo_description,
      @og_image_url, @is_featured, @allow_comments, @published_at
    )
  `);

  const updatePostStmt = db.prepare(`
    UPDATE posts SET
      title = @title,
      slug = @slug,
      content_type = @content_type,
      excerpt = @excerpt,
      content_blocks_json = @content_blocks_json,
      content_html = @content_html,
      content_text = @content_text,
      document_url = @document_url,
      external_url = @external_url,
      featured_image_url = @featured_image_url,
      featured_image_alt = @featured_image_alt,
      status = @status,
      category_id = @category_id,
      author_id = @author_id,
      seo_title = @seo_title,
      seo_description = @seo_description,
      og_image_url = @og_image_url,
      is_featured = @is_featured,
      allow_comments = @allow_comments,
      published_at = @published_at,
      updated_at = CURRENT_TIMESTAMP
    WHERE id = @id
  `);

  const clearPostTagsStmt = db.prepare('DELETE FROM post_tags WHERE post_id = ?');
  const insertPostTagStmt = db.prepare('INSERT INTO post_tags (post_id, tag_id) VALUES (?, ?)');
  const deletePostStmt = db.prepare('DELETE FROM posts WHERE id = ?');

  const syncPostTags = db.transaction((postId, tagIds) => {
    clearPostTagsStmt.run(postId);
    for (const tagId of tagIds) {
      insertPostTagStmt.run(postId, tagId);
    }
  });

  const createPostTx = db.transaction((payload) => {
    const result = createPostStmt.run({
      ...payload,
      is_featured: payload.is_featured ? 1 : 0,
      allow_comments: payload.allow_comments ? 1 : 0
    });

    const postId = Number(result.lastInsertRowid);
    syncPostTags(postId, payload.tag_ids ?? []);
    return postId;
  });

  const updatePostTx = db.transaction((id, payload) => {
    const result = updatePostStmt.run({
      id,
      ...payload,
      is_featured: payload.is_featured ? 1 : 0,
      allow_comments: payload.allow_comments ? 1 : 0
    });

    if (result.changes === 0) {
      return null;
    }

    syncPostTags(id, payload.tag_ids ?? []);
    return id;
  });

  function hydratePost(row) {
    if (!row) {
      return null;
    }

    return {
      id: row.id,
      title: row.title,
      slug: row.slug,
      content_type: row.content_type,
      excerpt: row.excerpt,
      content_blocks_json: parseBlocksJson(row.content_blocks_json),
      content_html: row.content_html,
      content_text: row.content_text,
      document_url: row.document_url,
      external_url: row.external_url,
      featured_image_url: row.featured_image_url,
      featured_image_alt: row.featured_image_alt,
      status: row.status,
      category_id: row.category_id,
      author_id: row.author_id,
      seo_title: row.seo_title,
      seo_description: row.seo_description,
      og_image_url: row.og_image_url,
      is_featured: Boolean(row.is_featured),
      allow_comments: Boolean(row.allow_comments),
      published_at: row.published_at,
      created_at: row.created_at,
      updated_at: row.updated_at,
      category: row.category_ref_id
        ? { id: row.category_ref_id, name: row.category_name, slug: row.category_slug }
        : null,
      author: row.author_ref_id
        ? { id: row.author_ref_id, name: row.author_name, slug: row.author_slug }
        : null,
      tags: getPostTagsStmt.all(row.id)
    };
  }

  return {
    listAdminPosts(filters = {}) {
      const page = filters.page ?? 1;
      const limit = filters.limit ?? 20;
      const offset = (page - 1) * limit;
      const params = { limit, offset };
      const whereClause = buildAdminWhere(filters, params);

      const rows = db
        .prepare(`
        SELECT
          p.*,
          c.id AS category_ref_id,
          c.name AS category_name,
          c.slug AS category_slug,
          a.id AS author_ref_id,
          a.name AS author_name,
          a.slug AS author_slug
        FROM posts p
        LEFT JOIN categories c ON c.id = p.category_id
        LEFT JOIN authors a ON a.id = p.author_id
        ${whereClause}
        ORDER BY p.created_at DESC, p.id DESC
        LIMIT @limit OFFSET @offset
      `)
        .all(params);

      return rows.map((row) => hydratePost(row));
    },

    getAdminPostById(id) {
      const row = getPostByIdBaseStmt.get(id);
      return hydratePost(row);
    },

    createPost(payload) {
      const postId = createPostTx(payload);
      return this.getAdminPostById(postId);
    },

    updatePost(id, payload) {
      const updatedId = updatePostTx(id, payload);
      if (!updatedId) {
        return null;
      }

      return this.getAdminPostById(updatedId);
    },

    deletePost(id) {
      clearPostTagsStmt.run(id);
      deletePostStmt.run(id);
    },

    listPublicPosts(filters = {}) {
      const page = filters.page ?? 1;
      const limit = filters.limit ?? 20;
      const offset = (page - 1) * limit;
      const params = { limit, offset };
      const whereClause = buildPublicWhere(filters, params);

      return db
        .prepare(`
        SELECT
          p.id,
          p.title,
          p.slug,
          p.content_type,
          p.excerpt,
          p.document_url,
          p.external_url,
          p.featured_image_url,
          p.featured_image_alt,
          p.published_at,
          p.seo_title,
          p.seo_description,
          p.is_featured,
          c.id AS category_id,
          c.name AS category_name,
          c.slug AS category_slug,
          a.id AS author_id,
          a.name AS author_name,
          a.slug AS author_slug
        FROM posts p
        LEFT JOIN categories c ON c.id = p.category_id
        LEFT JOIN authors a ON a.id = p.author_id
        ${whereClause}
        ORDER BY p.published_at DESC, p.id DESC
        LIMIT @limit OFFSET @offset
      `)
        .all(params)
        .map((row) => ({
          id: row.id,
          title: row.title,
          slug: row.slug,
          content_type: row.content_type,
          excerpt: row.excerpt,
          document_url: row.document_url,
          external_url: row.external_url,
          featured_image_url: row.featured_image_url,
          featured_image_alt: row.featured_image_alt,
          published_at: row.published_at,
          seo_title: row.seo_title,
          seo_description: row.seo_description,
          is_featured: Boolean(row.is_featured),
          category: row.category_id
            ? { id: row.category_id, name: row.category_name, slug: row.category_slug }
            : null,
          author: row.author_id
            ? { id: row.author_id, name: row.author_name, slug: row.author_slug }
            : null,
          tags: getPostTagsStmt.all(row.id)
        }));
    },

    getPublicPostBySlug(slug) {
      const row = getPublishedPostBySlugBaseStmt.get(slug);
      return hydratePost(row);
    }
  };
}
