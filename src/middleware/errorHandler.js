import { ZodError } from 'zod';

function isUniqueConstraintError(err) {
  return err?.code === 'SQLITE_CONSTRAINT_UNIQUE'
    || (typeof err?.message === 'string' && err.message.includes('UNIQUE constraint failed'));
}

export function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

  if (err instanceof ZodError) {
    const message = err.issues.map((issue) => issue.message).join(', ') || 'Invalid input';
    return res.status(400).json({ ok: false, error: message });
  }

  if (isUniqueConstraintError(err)) {
    return res.status(409).json({ ok: false, error: err.publicMessage ?? 'Resource already exists' });
  }

  if (err?.statusCode && err?.publicMessage) {
    return res.status(err.statusCode).json({ ok: false, error: err.publicMessage });
  }

  return res.status(500).json({ ok: false, error: 'Internal server error' });
}
