import { Router } from 'express';
import { requestCodeSchema, verifyCodeSchema, parseAuthError } from './auth.validation.js';

export function createAuthRouter(options) {
  const { authService, verifyToken, requireAdmin, leadsService } = options;

  const router = Router();

  router.post('/request-code', async (req, res) => {
    try {
      const { email } = requestCodeSchema.parse(req.body);
      await authService.requestCode(email);
      return res.json({ ok: true });
    } catch (error) {
      const statusCode = error.statusCode ?? 400;
      const message = error.publicMessage ?? parseAuthError(error);
      return res.status(statusCode).json({ ok: false, error: message });
    }
  });

  router.post('/verify-code', (req, res) => {
    try {
      const { email, code } = verifyCodeSchema.parse(req.body);
      const result = authService.verifyCode(email, code);
      return res.json({ ok: true, ...result });
    } catch (error) {
      const statusCode = error.statusCode ?? 400;
      const message = error.publicMessage ?? parseAuthError(error);
      return res.status(statusCode).json({ ok: false, error: message });
    }
  });

  router.get('/me', (req, res) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ ok: false });
    }

    try {
      const decoded = verifyToken(authHeader.slice(7));
      return res.json({ ok: true, email: decoded.email, exp: decoded.exp });
    } catch {
      return res.status(401).json({ ok: false });
    }
  });

  router.get('/verified-emails', requireAdmin, (req, res) => {
    try {
      const emails = leadsService.getVerifiedEmailStrings();
      return res.json({ ok: true, emails });
    } catch {
      return res.status(500).json({ ok: false, error: 'Failed to read emails' });
    }
  });

  return router;
}
