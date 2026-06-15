import { Router } from 'express';
import {
  createUserSchema,
  loginSchema,
  verifyOtpSchema,
  parseUsersError
} from './users.validation.js';

export function createAdminUsersRouter(options) {
  const { usersService, requireAdmin } = options;
  const router = Router();

  router.use(requireAdmin);

  router.post('/', async (req, res) => {
    try {
      const payload = createUserSchema.parse(req.body);
      const user = await usersService.createUser(payload);
      return res.status(201).json({ ok: true, user });
    } catch (error) {
      const statusCode = error.statusCode ?? 400;
      const message = error.publicMessage ?? parseUsersError(error);
      return res.status(statusCode).json({ ok: false, error: message });
    }
  });

  return router;
}

export function createUsersPublicRouter(options) {
  const { usersService } = options;
  const router = Router();

  router.post('/login', async (req, res) => {
    try {
      const { email, password } = loginSchema.parse(req.body);
      await usersService.login(email, password);
      return res.json({ ok: true });
    } catch (error) {
      const statusCode = error.statusCode ?? 400;
      const message = error.publicMessage ?? parseUsersError(error);
      return res.status(statusCode).json({ ok: false, error: message });
    }
  });

  router.post('/verify-otp', (req, res) => {
    try {
      const { email, code } = verifyOtpSchema.parse(req.body);
      const result = usersService.verifyOtp(email, code);
      return res.json({ ok: true, ...result });
    } catch (error) {
      const statusCode = error.statusCode ?? 400;
      const message = error.publicMessage ?? parseUsersError(error);
      return res.status(statusCode).json({ ok: false, error: message });
    }
  });

  return router;
}
