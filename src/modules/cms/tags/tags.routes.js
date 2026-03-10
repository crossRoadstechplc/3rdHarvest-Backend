import { Router } from 'express';
import { tagBodySchema, tagIdParamSchema, parseTagError } from './tags.validation.js';

export function createAdminTagsRouter(options) {
  const { tagsService, requireAdmin } = options;
  const router = Router();

  router.use(requireAdmin);

  router.get('/', (req, res) => {
    const tags = tagsService.listTags();
    return res.json({ ok: true, tags });
  });

  router.post('/', (req, res) => {
    try {
      const payload = tagBodySchema.parse(req.body);
      const tag = tagsService.createTag(payload);
      return res.status(201).json({ ok: true, tag });
    } catch (error) {
      const statusCode = error.statusCode ?? 400;
      const message = error.publicMessage ?? parseTagError(error);
      return res.status(statusCode).json({ ok: false, error: message });
    }
  });

  router.put('/:id', (req, res) => {
    try {
      const { id } = tagIdParamSchema.parse(req.params);
      const payload = tagBodySchema.parse(req.body);
      const tag = tagsService.updateTag(id, payload);

      if (!tag) {
        return res.status(404).json({ ok: false, error: 'Tag not found' });
      }

      return res.json({ ok: true, tag });
    } catch (error) {
      const statusCode = error.statusCode ?? 400;
      const message = error.publicMessage ?? parseTagError(error);
      return res.status(statusCode).json({ ok: false, error: message });
    }
  });

  router.delete('/:id', (req, res) => {
    try {
      const { id } = tagIdParamSchema.parse(req.params);
      tagsService.deleteTag(id);
      return res.json({ ok: true });
    } catch (error) {
      const statusCode = error.statusCode ?? 400;
      const message = error.publicMessage ?? parseTagError(error);
      return res.status(statusCode).json({ ok: false, error: message });
    }
  });

  return router;
}

export function createPublicTagsRouter(options) {
  const { tagsService } = options;
  const router = Router();

  router.get('/', (req, res) => {
    const tags = tagsService.listTags();
    return res.json({ ok: true, tags });
  });

  return router;
}
