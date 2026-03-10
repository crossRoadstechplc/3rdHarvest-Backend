import { verifyToken } from '../lib/jwt.js';

export function createRequireAdmin(env) {
  return function requireAdmin(req, res, next) {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ ok: false, error: 'Unauthorized' });
    }

    try {
      const token = authHeader.slice(7);
      const decoded = verifyToken(token, env.JWT_SECRET);
      if (decoded.role !== 'admin') {
        return res.status(401).json({ ok: false, error: 'Unauthorized' });
      }

      req.admin = decoded;
      return next();
    } catch {
      return res.status(401).json({ ok: false, error: 'Unauthorized' });
    }
  };
}
