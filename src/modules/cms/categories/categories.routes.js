import { Router } from 'express';
import {
  categoryBodySchema,
  categoryIdParamSchema,
  parseCategoryError
} from './categories.validation.js';

export function createAdminCategoriesRouter(options) {
  const { categoriesService, requireAdmin } = options;
  const router = Router();

  router.use(requireAdmin);

  router.get('/', (req, res) => {
    const categories = categoriesService.listCategories();
    return res.json({ ok: true, categories });
  });

  router.post('/', (req, res) => {
    try {
      const payload = categoryBodySchema.parse(req.body);
      const category = categoriesService.createCategory(payload);
      return res.status(201).json({ ok: true, category });
    } catch (error) {
      const statusCode = error.statusCode ?? 400;
      const message = error.publicMessage ?? parseCategoryError(error);
      return res.status(statusCode).json({ ok: false, error: message });
    }
  });

  router.put('/:id', (req, res) => {
    try {
      const { id } = categoryIdParamSchema.parse(req.params);
      const payload = categoryBodySchema.parse(req.body);
      const category = categoriesService.updateCategory(id, payload);

      if (!category) {
        return res.status(404).json({ ok: false, error: 'Category not found' });
      }

      return res.json({ ok: true, category });
    } catch (error) {
      const statusCode = error.statusCode ?? 400;
      const message = error.publicMessage ?? parseCategoryError(error);
      return res.status(statusCode).json({ ok: false, error: message });
    }
  });

  router.delete('/:id', (req, res) => {
    try {
      const { id } = categoryIdParamSchema.parse(req.params);
      categoriesService.deleteCategory(id);
      return res.json({ ok: true });
    } catch (error) {
      const statusCode = error.statusCode ?? 400;
      const message = error.publicMessage ?? parseCategoryError(error);
      return res.status(statusCode).json({ ok: false, error: message });
    }
  });

  return router;
}

export function createPublicCategoriesRouter(options) {
  const { categoriesService } = options;
  const router = Router();

  router.get('/', (req, res) => {
    const categories = categoriesService.listCategories();
    return res.json({ ok: true, categories });
  });

  return router;
}
