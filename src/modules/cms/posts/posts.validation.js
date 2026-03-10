import { z } from 'zod';
import { validateSlug } from '../../../lib/slug.js';
import { postBlocksSchema } from './blocks.validation.js';

const nullableInt = z.coerce.number().int().positive().nullable().optional();
const nullableString = z.string().nullable().optional();
const nullableUrl = z.string().url().optional().nullable().or(z.literal(''));

const slugSchema = z.string().min(1).refine(validateSlug, {
  message: 'Slug must contain only lowercase letters, numbers, and hyphens'
});

export const postBodySchema = z
  .object({
    title: z.string().trim().min(1, 'Title is required'),
    slug: slugSchema,
    content_type: z.enum(['insight', 'publication', 'update']).default('insight'),
    excerpt: nullableString,
    content_blocks_json: postBlocksSchema.optional(),
    content_html: z.string().min(1).optional(),
    document_url: nullableUrl,
    external_url: nullableUrl,
    featured_image_url: nullableString,
    featured_image_alt: nullableString,
    status: z.enum(['draft', 'published', 'archived', 'scheduled']).default('draft'),
    category_id: nullableInt,
    author_id: nullableInt,
    seo_title: nullableString,
    seo_description: nullableString,
    og_image_url: nullableString,
    is_featured: z.boolean().optional().default(false),
    allow_comments: z.boolean().optional().default(false),
    published_at: nullableString,
    tag_ids: z.array(z.coerce.number().int().positive()).optional().default([])
  })
  .superRefine((payload, ctx) => {
    const hasBlocks =
      Array.isArray(payload.content_blocks_json) && payload.content_blocks_json.length > 0;
    const hasHtml = typeof payload.content_html === 'string' && payload.content_html.trim().length > 0;

    if (!hasBlocks && !hasHtml) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'content_blocks_json is required (or provide legacy content_html)',
        path: ['content_blocks_json']
      });
    }
  });

export const postIdParamSchema = z.object({
  id: z.coerce.number().int().positive()
});

export const postSlugParamSchema = z.object({
  slug: slugSchema
});

export const adminListQuerySchema = z.object({
  status: z.enum(['draft', 'published', 'archived', 'scheduled']).optional(),
  content_type: z.enum(['insight', 'publication', 'update']).optional(),
  category_id: z.coerce.number().int().positive().optional(),
  author_id: z.coerce.number().int().positive().optional(),
  search: z.string().optional(),
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().positive().max(100).optional().default(20)
});

export const publicListQuerySchema = z.object({
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().positive().max(100).optional().default(20),
  content_type: z.enum(['insight', 'publication', 'update']).optional(),
  category: z.string().optional(),
  tag: z.string().optional(),
  search: z.string().optional(),
  featured: z.union([z.literal('true'), z.literal('false')]).optional()
});

export function parsePostError(error) {
  if (error instanceof z.ZodError) {
    return error.issues.map((issue) => issue.message).join(', ');
  }

  return 'Invalid input';
}
