import { z } from 'zod';

export const uploadBodySchema = z.object({
  postId: z
    .preprocess((value) => {
      if (value === undefined || value === null || value === '') {
        return undefined;
      }
      return Number(value);
    }, z.number().int().positive().optional())
    .optional()
});

export function parseUploadError(error) {
  if (error instanceof z.ZodError) {
    return error.issues.map((issue) => issue.message).join(', ');
  }

  return 'Invalid upload payload';
}
