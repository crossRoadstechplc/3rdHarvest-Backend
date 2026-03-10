import { Router } from 'express';
import {
  authorBodySchema,
  authorIdParamSchema,
  parseAuthorError
} from './authors.validation.js';

export function createAdminAuthorsRouter(options) {
  const { authorsService, requireAdmin } = options;
  const router = Router();

  router.use(requireAdmin);

  router.get('/', (req, res) => {
    const authors = authorsService.listAuthors();
    return res.json({ ok: true, authors });
  });

  router.post('/', (req, res) => {
    try {
      const payload = authorBodySchema.parse(req.body);
      const author = authorsService.createAuthor(payload);
      return res.status(201).json({ ok: true, author });
    } catch (error) {
      const statusCode = error.statusCode ?? 400;
      const message = error.publicMessage ?? parseAuthorError(error);
      return res.status(statusCode).json({ ok: false, error: message });
    }
  });

  router.put('/:id', (req, res) => {
    try {
      const { id } = authorIdParamSchema.parse(req.params);
      const payload = authorBodySchema.parse(req.body);
      const author = authorsService.updateAuthor(id, payload);

      if (!author) {
        return res.status(404).json({ ok: false, error: 'Author not found' });
      }

      return res.json({ ok: true, author });
    } catch (error) {
      const statusCode = error.statusCode ?? 400;
      const message = error.publicMessage ?? parseAuthorError(error);
      return res.status(statusCode).json({ ok: false, error: message });
    }
  });

  router.delete('/:id', (req, res) => {
    try {
      const { id } = authorIdParamSchema.parse(req.params);
      authorsService.deleteAuthor(id);
      return res.json({ ok: true });
    } catch (error) {
      const statusCode = error.statusCode ?? 400;
      const message = error.publicMessage ?? parseAuthorError(error);
      return res.status(statusCode).json({ ok: false, error: message });
    }
  });

  return router;
}

export function createPublicAuthorsRouter(options) {
  const { authorsService } = options;
  const router = Router();

  router.get('/', (req, res) => {
    const authors = authorsService.listPublicAuthors();
    return res.json({ ok: true, authors });
  });

  return router;
}
