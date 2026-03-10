import { z } from 'zod';

const SAFE_RELATIVE_URL_REGEX = /^\/[a-zA-Z0-9/_\-.~]+$/;

function isSafeRelativeUrl(value) {
  if (typeof value !== 'string') {
    return false;
  }

  if (!SAFE_RELATIVE_URL_REGEX.test(value)) {
    return false;
  }

  if (value.includes('..') || value.startsWith('//')) {
    return false;
  }

  return true;
}

function isAllowedUrl(value) {
  if (typeof value !== 'string' || value.trim().length === 0) {
    return false;
  }

  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return isSafeRelativeUrl(value);
  }
}

const nonEmptyText = z.string().trim().min(1);

const headingBlockSchema = z.object({
  id: nonEmptyText,
  type: z.literal('heading'),
  order: z.number().finite(),
  data: z.object({
    text: nonEmptyText,
    level: z.union([
      z.literal(1),
      z.literal(2),
      z.literal(3),
      z.literal(4),
      z.literal(5),
      z.literal(6)
    ])
  })
});

const paragraphBlockSchema = z.object({
  id: nonEmptyText,
  type: z.literal('paragraph'),
  order: z.number().finite(),
  data: z.object({
    html: z.string()
  })
});

const imageBlockSchema = z.object({
  id: nonEmptyText,
  type: z.literal('image'),
  order: z.number().finite(),
  data: z.object({
    url: z.string().refine(isAllowedUrl, 'Image URL must be valid'),
    alt: z.string().optional(),
    caption: z.string().optional()
  })
});

const videoBlockSchema = z.object({
  id: nonEmptyText,
  type: z.literal('video'),
  order: z.number().finite(),
  data: z.object({
    url: z.string().refine(isAllowedUrl, 'Video URL must be valid'),
    caption: z.string().optional()
  })
});

const quoteBlockSchema = z.object({
  id: nonEmptyText,
  type: z.literal('quote'),
  order: z.number().finite(),
  data: z.object({
    text: nonEmptyText,
    cite: z.string().optional()
  })
});

const dividerBlockSchema = z.object({
  id: nonEmptyText,
  type: z.literal('divider'),
  order: z.number().finite(),
  data: z.object({})
});

const linkCardBlockSchema = z.object({
  id: nonEmptyText,
  type: z.literal('linkCard'),
  order: z.number().finite(),
  data: z.object({
    url: z.string().refine(isAllowedUrl, 'Link URL must be valid'),
    title: nonEmptyText,
    description: z.string().optional()
  })
});

const postBlockSchema = z.discriminatedUnion('type', [
  headingBlockSchema,
  paragraphBlockSchema,
  imageBlockSchema,
  videoBlockSchema,
  quoteBlockSchema,
  dividerBlockSchema,
  linkCardBlockSchema
]);

export const postBlocksSchema = z.array(postBlockSchema).superRefine((blocks, ctx) => {
  const seen = new Set();
  for (let i = 0; i < blocks.length; i += 1) {
    const block = blocks[i];
    if (seen.has(block.id)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `Duplicate block id: ${block.id}`,
        path: [i, 'id']
      });
    } else {
      seen.add(block.id);
    }
  }
});

export function validatePostBlocks(blocks) {
  return postBlocksSchema.parse(blocks);
}
