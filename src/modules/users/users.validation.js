import { z } from 'zod';

const emailSchema = z.string().email();

export const createUserSchema = z.object({
  name: z.string().trim().min(1),
  email: emailSchema,
  password: z.string().min(8),
  role: z.string().trim().min(1).optional()
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1)
});

export const verifyOtpSchema = z.object({
  email: emailSchema,
  code: z.string().regex(/^\d{6}$/)
});

export function parseUsersError(error) {
  if (error instanceof z.ZodError) {
    return error.issues.map((issue) => issue.message).join(', ');
  }

  return 'Invalid input';
}
