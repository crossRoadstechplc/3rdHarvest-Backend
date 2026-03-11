import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { signAdminToken } from '../../../lib/jwt.js';
import { createTestApp } from '../../../../tests/helpers/testApp.js';

function adminAuth() {
  const token = signAdminToken({ role: 'admin' }, 300, 'test-secret');
  return { Authorization: `Bearer ${token}` };
}

async function seedRefs(app) {
  const headers = adminAuth();

  const category = await request(app)
    .post('/api/admin/categories')
    .set(headers)
    .send({ name: 'Tech', slug: 'tech', description: 'Tech' });

  const author = await request(app)
    .post('/api/admin/authors')
    .set(headers)
    .send({ name: 'John Writer', slug: 'john-writer', is_active: true });

  const tag1 = await request(app)
    .post('/api/admin/tags')
    .set(headers)
    .send({ name: 'AI', slug: 'ai' });

  const tag2 = await request(app)
    .post('/api/admin/tags')
    .set(headers)
    .send({ name: 'Cloud', slug: 'cloud' });

  return {
    categoryId: category.body.category.id,
    authorId: author.body.author.id,
    tag1Id: tag1.body.tag.id,
    tag2Id: tag2.body.tag.id
  };
}

function makeBlocks(overrides = {}) {
  return [
    { id: 'b1', type: 'heading', order: 1, data: { text: overrides.heading ?? 'Post Heading', level: 2 } },
    {
      id: 'b2',
      type: 'paragraph',
      order: 2,
      data: { html: overrides.paragraphHtml ?? '<p>Hello <strong>world</strong></p>' }
    },
    {
      id: 'b3',
      type: 'quote',
      order: 3,
      data: { text: 'Quote line', cite: '3rd Harvest' }
    }
  ];
}

function makePostPayload(refs, overrides = {}) {
  return {
    title: 'Hello Post',
    slug: 'hello-post',
    content_type: 'insight',
    excerpt: 'short',
    content_blocks_json: makeBlocks(),
    document_url: null,
    external_url: null,
    featured_image_url: 'https://example.com/f.jpg',
    featured_image_alt: 'feature',
    status: 'draft',
    category_id: refs.categoryId,
    author_id: refs.authorId,
    seo_title: 'SEO title',
    seo_description: 'SEO desc',
    og_image_url: 'https://example.com/og.jpg',
    is_featured: false,
    allow_comments: false,
    published_at: null,
    tag_ids: [refs.tag1Id, refs.tag2Id],
    ...overrides
  };
}

describe('posts routes - blocks flow', () => {
  it('create post with valid content_blocks_json succeeds', async () => {
    const { app, db } = createTestApp();
    const refs = await seedRefs(app);

    const response = await request(app)
      .post('/api/admin/posts')
      .set(adminAuth())
      .send(makePostPayload(refs));

    expect(response.status).toBe(201);
    expect(response.body.ok).toBe(true);
    expect(Array.isArray(response.body.post.content_blocks_json)).toBe(true);

    db.close();
  });

  it('create post stores JSON + HTML + text', async () => {
    const { app, db } = createTestApp();
    const refs = await seedRefs(app);

    const response = await request(app)
      .post('/api/admin/posts')
      .set(adminAuth())
      .send(
        makePostPayload(refs, {
          slug: 'store-all-three',
          content_blocks_json: makeBlocks({
            paragraphHtml:
              '<p onclick="evil()">Hi<script>alert(1)</script><a href="javascript:bad()">x</a></p>'
          })
        })
      );

    const row = db
      .prepare('SELECT content_blocks_json, content_html, content_text FROM posts WHERE id = ?')
      .get(response.body.post.id);

    expect(response.status).toBe(201);
    expect(typeof row.content_blocks_json).toBe('string');
    expect(row.content_html.includes('<script')).toBe(false);
    expect(row.content_html.includes('onclick')).toBe(false);
    expect(row.content_html.includes('javascript:')).toBe(false);
    expect(row.content_text.length).toBeGreaterThan(0);

    db.close();
  });

  it('update post replaces JSON + HTML + text correctly', async () => {
    const { app, db } = createTestApp();
    const refs = await seedRefs(app);

    const created = await request(app)
      .post('/api/admin/posts')
      .set(adminAuth())
      .send(makePostPayload(refs, { slug: 'replace-content' }));

    const updated = await request(app)
      .put(`/api/admin/posts/${created.body.post.id}`)
      .set(adminAuth())
      .send(
        makePostPayload(refs, {
          slug: 'replace-content',
          content_blocks_json: makeBlocks({ heading: 'Updated Heading', paragraphHtml: '<p>Updated text</p>' })
        })
      );

    expect(updated.status).toBe(200);
    expect(updated.body.post.content_html).toContain('Updated Heading');
    expect(updated.body.post.content_text).toContain('Updated text');
    expect(updated.body.post.content_blocks_json[0].data.text).toBe('Updated Heading');

    db.close();
  });

  it('invalid blocks rejected', async () => {
    const { app, db } = createTestApp();
    const refs = await seedRefs(app);

    const response = await request(app)
      .post('/api/admin/posts')
      .set(adminAuth())
      .send(
        makePostPayload(refs, {
          slug: 'invalid-blocks',
          content_blocks_json: [{ id: 'x', type: 'heading', order: 1, data: { text: '', level: 9 } }]
        })
      );

    expect(response.status).toBe(400);
    expect(response.body.ok).toBe(false);

    db.close();
  });

  it('published status auto-sets published_at', async () => {
    const { app, db } = createTestApp();
    const refs = await seedRefs(app);

    const response = await request(app)
      .post('/api/admin/posts')
      .set(adminAuth())
      .send(makePostPayload(refs, { slug: 'auto-publish-at', status: 'published', published_at: null }));

    expect(response.status).toBe(201);
    expect(response.body.post.status).toBe('published');
    expect(response.body.post.published_at).toBeTypeOf('string');

    db.close();
  });

  it('admin get post returns parsed blocks/json + html + text', async () => {
    const { app, db } = createTestApp();
    const refs = await seedRefs(app);

    const created = await request(app)
      .post('/api/admin/posts')
      .set(adminAuth())
      .send(makePostPayload(refs, { slug: 'admin-get-blocks' }));

    const fetched = await request(app)
      .get(`/api/admin/posts/${created.body.post.id}`)
      .set(adminAuth());

    expect(fetched.status).toBe(200);
    expect(Array.isArray(fetched.body.post.content_blocks_json)).toBe(true);
    expect(fetched.body.post.content_html).toContain('Post Heading');
    expect(fetched.body.post.content_text.length).toBeGreaterThan(0);

    db.close();
  });

  it('public post by slug returns HTML/text and expected metadata', async () => {
    const { app, db } = createTestApp();
    const refs = await seedRefs(app);

    await request(app)
      .post('/api/admin/posts')
      .set(adminAuth())
      .send(
        makePostPayload(refs, {
          slug: 'public-shape',
          status: 'published',
          content_type: 'publication',
          document_url: 'https://example.com/docs/public-shape.pdf',
          external_url: 'https://example.com/public-shape'
        })
      );

    const response = await request(app).get('/api/posts/public-shape');

    expect(response.status).toBe(200);
    expect(response.body.ok).toBe(true);
    expect(response.body.post.slug).toBe('public-shape');
    expect(response.body.post.content_html).toBeTypeOf('string');
    expect(response.body.post.content_text).toBeTypeOf('string');
    expect(Array.isArray(response.body.post.content_blocks_json)).toBe(true);
    expect(response.body.post.content_type).toBe('publication');
    expect(response.body.post.document_url).toBe('https://example.com/docs/public-shape.pdf');
    expect(response.body.post.external_url).toBe('https://example.com/public-shape');
    expect(response.body.post.category.slug).toBe('tech');
    expect(response.body.post.author.slug).toBe('john-writer');
    expect(Array.isArray(response.body.post.tags)).toBe(true);

    db.close();
  });

  it('existing tag/category/author associations still work', async () => {
    const { app, db } = createTestApp();
    const refs = await seedRefs(app);

    const response = await request(app)
      .post('/api/admin/posts')
      .set(adminAuth())
      .send(makePostPayload(refs, { slug: 'assoc-post' }));

    expect(response.status).toBe(201);
    expect(response.body.post.category.id).toBe(refs.categoryId);
    expect(response.body.post.author.id).toBe(refs.authorId);
    expect(response.body.post.tags).toHaveLength(2);

    db.close();
  });

  it('duplicate slug behavior still works', async () => {
    const { app, db } = createTestApp();
    const refs = await seedRefs(app);

    await request(app)
      .post('/api/admin/posts')
      .set(adminAuth())
      .send(makePostPayload(refs, { slug: 'dup-slug' }));

    const duplicate = await request(app)
      .post('/api/admin/posts')
      .set(adminAuth())
      .send(makePostPayload(refs, { slug: 'dup-slug' }));

    expect(duplicate.status).toBe(409);
    expect(duplicate.body).toEqual({ ok: false, error: 'Post slug already exists' });

    db.close();
  });

  it('authorization still enforced', async () => {
    const { app, db } = createTestApp();
    const refs = await seedRefs(app);

    const response = await request(app)
      .post('/api/admin/posts')
      .send(makePostPayload(refs, { slug: 'auth-enforced' }));

    expect(response.status).toBe(401);
    expect(response.body).toEqual({ ok: false, error: 'Unauthorized' });

    db.close();
  });

  it('legacy content_html-only create path still works for compatibility', async () => {
    const { app, db } = createTestApp();
    const refs = await seedRefs(app);

    const response = await request(app)
      .post('/api/admin/posts')
      .set(adminAuth())
      .send({
        ...makePostPayload(refs, { slug: 'legacy-html-only' }),
        content_blocks_json: undefined,
        content_html: '<p>Legacy html content</p>'
      });

    expect(response.status).toBe(201);
    expect(response.body.post.content_blocks_json).toBeNull();
    expect(response.body.post.content_html).toContain('Legacy html content');

    db.close();
  });

  it('existing post list endpoints still work', async () => {
    const { app, db } = createTestApp();
    const refs = await seedRefs(app);

    await request(app)
      .post('/api/admin/posts')
      .set(adminAuth())
      .send(makePostPayload(refs, { slug: 'list-a', title: 'List A', status: 'published' }));

    await request(app)
      .post('/api/admin/posts')
      .set(adminAuth())
      .send(makePostPayload(refs, { slug: 'list-b', title: 'List B', status: 'draft' }));

    const adminList = await request(app)
      .get('/api/admin/posts')
      .set(adminAuth());
    const publicList = await request(app).get('/api/posts');

    expect(adminList.status).toBe(200);
    expect(adminList.body.ok).toBe(true);
    expect(Array.isArray(adminList.body.posts)).toBe(true);
    expect(adminList.body.posts.some((p) => p.slug === 'list-a')).toBe(true);
    expect(adminList.body.posts.some((p) => p.slug === 'list-b')).toBe(true);

    expect(publicList.status).toBe(200);
    expect(publicList.body.ok).toBe(true);
    expect(Array.isArray(publicList.body.posts)).toBe(true);
    expect(publicList.body.posts.some((p) => p.slug === 'list-a')).toBe(true);
    expect(publicList.body.posts.some((p) => p.slug === 'list-b')).toBe(false);

    db.close();
  });

  it('sends newsletter email when post is created as published', async () => {
    const { app, db, sentNewsletterPostEmails } = createTestApp();
    const refs = await seedRefs(app);

    await request(app)
      .post('/api/newsletter/subscribe')
      .send({ email: 'subscriber1@example.com' });

    await request(app)
      .post('/api/newsletter/subscribe')
      .send({ email: 'subscriber2@example.com' });

    await request(app)
      .post('/api/newsletter/subscribe')
      .send({ email: 'unsubscribe-me@example.com' });

    await request(app)
      .post('/api/newsletter/unsubscribe')
      .send({ email: 'unsubscribe-me@example.com' });

    const response = await request(app)
      .post('/api/admin/posts')
      .set(adminAuth())
      .send(makePostPayload(refs, { slug: 'notify-on-create', status: 'published' }));

    expect(response.status).toBe(201);

    await new Promise((resolve) => setTimeout(resolve, 10));

    expect(sentNewsletterPostEmails.map((item) => item.email).sort()).toEqual([
      'subscriber1@example.com',
      'subscriber2@example.com'
    ]);
    expect(sentNewsletterPostEmails[0].postUrl).toContain('/insights/notify-on-create');
    expect(sentNewsletterPostEmails[0].unsubscribeUrl).toContain('/api/newsletter/unsubscribe?token=');

    db.close();
  });

  it('forces public insights URL when legacy api post base is configured', async () => {
    const { app, db, sentNewsletterPostEmails } = createTestApp({
      env: {
        PUBLIC_SITE_BASE_URL: 'https://3rdharvest.org',
        PUBLIC_POST_BASE_URL: 'https://3rdharvest.org/api/posts'
      }
    });
    const refs = await seedRefs(app);

    await request(app)
      .post('/api/newsletter/subscribe')
      .send({ email: 'subscriber@example.com' });

    const response = await request(app)
      .post('/api/admin/posts')
      .set(adminAuth())
      .send(makePostPayload(refs, { slug: 'public-link-override', status: 'published' }));

    expect(response.status).toBe(201);
    await new Promise((resolve) => setTimeout(resolve, 10));
    expect(sentNewsletterPostEmails).toHaveLength(1);
    expect(sentNewsletterPostEmails[0].postUrl).toBe(
      'https://3rdharvest.org/insights/public-link-override'
    );

    db.close();
  });

  it('sends notification only once when post transitions to published', async () => {
    const { app, db, sentNewsletterPostEmails } = createTestApp();
    const refs = await seedRefs(app);

    await request(app)
      .post('/api/newsletter/subscribe')
      .send({ email: 'subscriber@example.com' });

    const created = await request(app)
      .post('/api/admin/posts')
      .set(adminAuth())
      .send(makePostPayload(refs, { slug: 'notify-transition', status: 'draft' }));

    expect(created.status).toBe(201);
    expect(sentNewsletterPostEmails).toHaveLength(0);

    const firstPublish = await request(app)
      .put(`/api/admin/posts/${created.body.post.id}`)
      .set(adminAuth())
      .send(makePostPayload(refs, { slug: 'notify-transition', status: 'published' }));

    expect(firstPublish.status).toBe(200);
    await new Promise((resolve) => setTimeout(resolve, 10));
    expect(sentNewsletterPostEmails).toHaveLength(1);

    const secondPublish = await request(app)
      .put(`/api/admin/posts/${created.body.post.id}`)
      .set(adminAuth())
      .send(makePostPayload(refs, { slug: 'notify-transition', status: 'published' }));

    expect(secondPublish.status).toBe(200);
    await new Promise((resolve) => setTimeout(resolve, 10));
    expect(sentNewsletterPostEmails).toHaveLength(1);

    db.close();
  });
});
