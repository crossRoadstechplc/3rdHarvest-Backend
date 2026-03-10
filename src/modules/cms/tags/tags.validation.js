import { z } from 'zod';
import { validateSlug } from '../../../lib/slug.js';

const slugSchema = z.string().min(1).refine(validateSlug, {
  message: 'Slug must contain only lowercase letters, numbers, and hyphens'
});

export const tagBodySchema = z.object({
  name: z.string().trim().min(1, 'Name is required'),
  slug: slugSchema
});

export const tagIdParamSchema = z.object({
  id: z.coerce.number().int().positive()
});

export function parseTagError(error) {
  if (error instanceof z.ZodError) {
    return error.issues.map((issue) => issue.message).join(', ');
  }

  return 'Invalid input';
}
