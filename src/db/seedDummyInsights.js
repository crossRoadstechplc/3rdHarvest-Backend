import { createPostsRepository } from '../modules/cms/posts/posts.repository.js';
import { createPostsService } from '../modules/cms/posts/posts.service.js';
import { seedInsightsTaxonomy } from './seedInsightsTaxonomy.js';

const DUMMY_AUTHOR = {
  name: '3rd Harvest Editorial Team',
  slug: 'third-harvest-editorial-team',
  bio: 'Curated updates from 3rd Harvest programs and partners.',
  title: 'Editorial Team',
  email: 'insights@3rdharvest.local'
};

const DUMMY_POSTS = [
  {
    title: 'Coffee Systems Field Report: Sidama Loop Pilot',
    slug: 'coffee-systems-field-report-sidama-loop-pilot',
    content_type: 'insight',
    excerpt: 'Early outcomes from circular coffee processing and soil recovery pilots.',
    content_html:
      '<p>This field report summarizes first-cycle outcomes from the Sidama loop pilot.</p><p>Key results include improved compost quality, lower fuel use, and stronger cooperative coordination.</p>',
    status: 'published',
    is_featured: true,
    published_at: '2026-02-20T09:00:00.000Z',
    tag_slugs: ['field-report', 'research-insight']
  },
  {
    title: 'Concept Note: Renewable Micro-Utilities for Wet Mills',
    slug: 'concept-note-renewable-micro-utilities-for-wet-mills',
    content_type: 'publication',
    excerpt: 'A concept note on hybrid solar-biogas utility models for coffee wet mills.',
    content_html:
      '<p>This concept note outlines a phased rollout for renewable micro-utilities at wet mills.</p><p>The model combines solar generation, battery backup, and biogas from organic residues.</p>',
    document_url: 'https://example.com/docs/concept-note-micro-utilities.pdf',
    status: 'published',
    published_at: '2026-02-25T10:00:00.000Z',
    tag_slugs: ['concept-note', 'program-update']
  },
  {
    title: 'Program Update: Circular Agriculture Extension Sprint',
    slug: 'program-update-circular-agriculture-extension-sprint',
    content_type: 'update',
    excerpt: 'Progress update on extension support for circular agriculture practices.',
    content_html:
      '<p>The latest extension sprint reached six producer groups with practical modules on composting, residue management, and water reuse.</p>',
    external_url: 'https://example.com/updates/extension-sprint',
    status: 'published',
    published_at: '2026-03-01T08:30:00.000Z',
    tag_slugs: ['program-update', 'field-report']
  },
  {
    title: 'Research Insight: Community Resilience Metrics v1',
    slug: 'research-insight-community-resilience-metrics-v1',
    content_type: 'insight',
    excerpt: 'Baseline indicators used to track livelihood and climate resilience outcomes.',
    content_html:
      '<p>This insight introduces the first resilience metric set used across partner communities.</p><p>Indicators cover income stability, soil health, energy reliability, and participation.</p>',
    status: 'published',
    published_at: '2026-03-04T11:15:00.000Z',
    tag_slugs: ['research-insight']
  },
  {
    title: 'Publication: Integrated Coffee-Energy Circularity Framework',
    slug: 'publication-integrated-coffee-energy-circularity-framework',
    content_type: 'publication',
    excerpt: 'Framework publication connecting coffee systems, renewable energy, and circular design.',
    content_html:
      '<p>This publication documents the integrated framework used by 3rd Harvest initiatives.</p><p>It details implementation pathways, governance patterns, and practical financing options.</p>',
    document_url: 'https://example.com/docs/coffee-energy-circularity-framework.pdf',
    status: 'published',
    published_at: '2026-03-07T07:45:00.000Z',
    tag_slugs: ['research-insight', 'concept-note']
  }
];

function ensureDummyAuthor(db) {
  db.prepare(
    `
      INSERT OR IGNORE INTO authors (name, slug, bio, title, email, is_active)
      VALUES (@name, @slug, @bio, @title, @email, 1)
    `
  ).run(DUMMY_AUTHOR);

  return db.prepare('SELECT id FROM authors WHERE slug = ?').get(DUMMY_AUTHOR.slug)?.id ?? null;
}

export function seedDummyInsights(db) {
  seedInsightsTaxonomy(db);

  const categoryId = db.prepare('SELECT id FROM categories WHERE slug = ?').get('insights')?.id ?? null;
  const authorId = ensureDummyAuthor(db);
  const tagRows = db
    .prepare('SELECT id, slug FROM tags WHERE slug IN (?, ?, ?, ?)')
    .all('field-report', 'concept-note', 'program-update', 'research-insight');
  const tagIdsBySlug = new Map(tagRows.map((row) => [row.slug, row.id]));

  const postsRepository = createPostsRepository(db);
  const postsService = createPostsService(postsRepository);

  let created = 0;
  let skipped = 0;

  for (const post of DUMMY_POSTS) {
    const exists = db.prepare('SELECT id FROM posts WHERE slug = ?').get(post.slug);
    if (exists) {
      skipped += 1;
      continue;
    }

    postsService.createPost({
      title: post.title,
      slug: post.slug,
      content_type: post.content_type,
      excerpt: post.excerpt,
      content_html: post.content_html,
      document_url: post.document_url ?? null,
      external_url: post.external_url ?? null,
      featured_image_url: null,
      featured_image_alt: null,
      status: post.status,
      category_id: categoryId,
      author_id: authorId,
      seo_title: post.title,
      seo_description: post.excerpt,
      og_image_url: null,
      is_featured: Boolean(post.is_featured),
      allow_comments: false,
      published_at: post.published_at,
      tag_ids: (post.tag_slugs ?? [])
        .map((slug) => tagIdsBySlug.get(slug))
        .filter((id) => Number.isInteger(id))
    });

    created += 1;
  }

  return { created, skipped };
}
