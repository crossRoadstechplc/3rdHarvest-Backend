import { z } from 'zod';

export const newsletterSubscribeSchema = z.object({
  email: z.string().email(),
  source: z.string().optional()
});

export const newsletterUnsubscribeSchema = z.object({
  email: z.string().email()
});

export const newsletterUnsubscribeTokenQuerySchema = z.object({
  token: z.string().min(1)
});

export function parseNewsletterError(error) {
  if (error instanceof z.ZodError) {
    return error.issues.map((issue) => issue.message).join(', ');
  }

  return 'Invalid input';
}
