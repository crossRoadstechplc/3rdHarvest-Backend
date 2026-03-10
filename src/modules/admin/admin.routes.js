import { Router } from 'express';
import { adminLoginSchema, parseAdminError } from './admin.validation.js';

export function createAdminRouter(options) {
  const { adminService, requireAdmin, leadsService } = options;
  const router = Router();

  router.post('/login', (req, res) => {
    try {
      const { password } = adminLoginSchema.parse(req.body);
      const result = adminService.login(password);
      return res.json({ ok: true, ...result });
    } catch (error) {
      const statusCode = error.statusCode ?? 400;
      const message = error.publicMessage ?? parseAdminError(error);
      return res.status(statusCode).json({ ok: false, error: message });
    }
  });

  router.get('/leads', requireAdmin, (req, res) => {
    try {
      const leads = leadsService.getVerifiedLeadRecords();
      return res.json({ ok: true, leads });
    } catch {
      return res.status(500).json({ ok: false, error: 'Failed to read leads' });
    }
  });

  router.get('/leads/emails', requireAdmin, (req, res) => {
    try {
      const emails = leadsService.getVerifiedEmailStrings();
      return res.json({ ok: true, emails });
    } catch {
      return res.status(500).json({ ok: false, error: 'Failed to read lead emails' });
    }
  });

  return router;
}
