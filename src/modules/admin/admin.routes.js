import { Router } from 'express';
import { adminLoginSchema, parseAdminError } from './admin.validation.js';

export function createAdminRouter(options) {
  const { adminService, requireAdmin } = options;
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

  return router;
}
