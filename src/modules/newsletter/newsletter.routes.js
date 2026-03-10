import { Router } from 'express';
import {
  newsletterSubscribeSchema,
  newsletterUnsubscribeSchema,
  newsletterUnsubscribeTokenQuerySchema,
  parseNewsletterError
} from './newsletter.validation.js';

export function createNewsletterPublicRouter(options) {
  const { newsletterService } = options;
  const router = Router();

  router.post('/subscribe', async (req, res) => {
    try {
      const payload = newsletterSubscribeSchema.parse(req.body);
      await newsletterService.subscribeToNewsletter(payload.email, payload.source);
      return res.json({ ok: true });
    } catch (error) {
      const statusCode = error.statusCode ?? 400;
      const message = error.publicMessage ?? parseNewsletterError(error);
      return res.status(statusCode).json({ ok: false, error: message });
    }
  });

  router.post('/unsubscribe', (req, res) => {
    try {
      const payload = newsletterUnsubscribeSchema.parse(req.body);
      newsletterService.unsubscribeFromNewsletter(payload.email);
      return res.json({ ok: true });
    } catch (error) {
      const statusCode = error.statusCode ?? 400;
      const message = error.publicMessage ?? parseNewsletterError(error);
      return res.status(statusCode).json({ ok: false, error: message });
    }
  });

  router.get('/unsubscribe', (req, res) => {
    try {
      const { token } = newsletterUnsubscribeTokenQuerySchema.parse(req.query);
      newsletterService.unsubscribeByToken(token);
      return res.json({ ok: true });
    } catch (error) {
      const statusCode = error.statusCode ?? 400;
      const message = error.publicMessage ?? parseNewsletterError(error);
      return res.status(statusCode).json({ ok: false, error: message });
    }
  });

  return router;
}

export function createNewsletterAdminRouter(options) {
  const { newsletterService, requireAdmin } = options;
  const router = Router();

  router.use(requireAdmin);

  router.get('/newsletter-subscriptions', (req, res) => {
    const subscriptions = newsletterService.getNewsletterSubscriptions();
    return res.json({ ok: true, subscriptions });
  });

  router.get('/newsletter-subscriptions/emails', (req, res) => {
    const emails = newsletterService.getSubscribedNewsletterEmails();
    return res.json({ ok: true, emails });
  });

  return router;
}
