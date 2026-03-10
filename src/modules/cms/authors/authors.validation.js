import { z } from 'zod';
import { validateSlug } from '../../../lib/slug.js';

const slugSchema = z.string().min(1).refine(validateSlug, {
  message: 'Slug must contain only lowercase letters, numbers, and hyphens'
});

const optionalUrl = z.string().url().optional().or(z.literal(''));

export const authorBodySchema = z.object({
  name: z.string().trim().min(1, 'Name is required'),
  slug: slugSchema,
  bio: z.string().optional().default(''),
  title: z.string().optional().default(''),
  avatar_url: optionalUrl.optional().default(''),
  email: z.string().email().optional().or(z.literal('')).default(''),
  linkedin_url: optionalUrl.optional().default(''),
  is_active: z.boolean().optional().default(true)
});

export const authorIdParamSchema = z.object({
  id: z.coerce.number().int().positive()
});

export function parseAuthorError(error) {
  if (error instanceof z.ZodError) {
    return error.issues.map((issue) => issue.message).join(', ');
  }

  return 'Invalid input';
}
