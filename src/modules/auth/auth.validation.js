import { z } from 'zod';

const emailSchema = z.string().email();

export const requestCodeSchema = z.object({
  email: emailSchema
});

export const verifyCodeSchema = z.object({
  email: emailSchema,
  code: z.string().regex(/^\d{6}$/)
});

export function parseAuthError(error) {
  if (error instanceof z.ZodError) {
    return error.issues.map((issue) => issue.message).join(', ');
  }

  return 'Invalid input';
}
