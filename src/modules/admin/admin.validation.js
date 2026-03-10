import { z } from 'zod';

export const adminLoginSchema = z.object({
  password: z.string().min(1)
});

export function parseAdminError(error) {
  if (error instanceof z.ZodError) {
    return error.issues.map((issue) => issue.message).join(', ');
  }

  return 'Invalid input';
}
