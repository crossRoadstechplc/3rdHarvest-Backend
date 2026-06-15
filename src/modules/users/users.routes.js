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

  router.get('/', (req, res) => {
    try {
      const users = usersService.listUsers();
      return res.json({ ok: true, users });
    } catch {
      return res.status(500).json({ ok: false, error: 'Failed to read users' });
    }
  });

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

  router.delete('/:id', (req, res) => {
    try {
      const id = Number.parseInt(req.params.id, 10);
      if (Number.isNaN(id)) {
        return res.status(400).json({ ok: false, error: 'Invalid user id' });
      }

      usersService.deleteUser(id);
      return res.json({ ok: true });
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
