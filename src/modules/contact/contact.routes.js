import { Router } from 'express';
import { contactFormSchema, parseContactError } from './contact.validation.js';

export function createContactRouter(options) {
  const { contactService } = options;
  const router = Router();

  router.post('/', async (req, res) => {
    try {
      const payload = contactFormSchema.parse(req.body);
      await contactService.submitContactForm(payload);
      return res.json({ ok: true });
    } catch (error) {
      const statusCode = error.statusCode ?? 400;
      const message = error.publicMessage ?? parseContactError(error);
      return res.status(statusCode).json({ ok: false, error: message });
    }
  });

  return router;
}
