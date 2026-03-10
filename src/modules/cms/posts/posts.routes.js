import { Router } from 'express';
import {
  postBodySchema,
  postIdParamSchema,
  postSlugParamSchema,
  adminListQuerySchema,
  publicListQuerySchema,
  parsePostError
} from './posts.validation.js';

export function createAdminPostsRouter(options) {
  const { postsService, requireAdmin } = options;
  const router = Router();

  router.use(requireAdmin);

  router.get('/', (req, res) => {
    try {
      const query = adminListQuerySchema.parse(req.query);
      const posts = postsService.listAdminPosts(query);
      return res.json({ ok: true, posts, page: query.page, limit: query.limit });
    } catch (error) {
      const statusCode = error.statusCode ?? 400;
      const message = error.publicMessage ?? parsePostError(error);
      return res.status(statusCode).json({ ok: false, error: message });
    }
  });

  router.get('/:id', (req, res) => {
    try {
      const { id } = postIdParamSchema.parse(req.params);
      const post = postsService.getAdminPostById(id);
      if (!post) {
        return res.status(404).json({ ok: false, error: 'Post not found' });
      }

      return res.json({ ok: true, post });
    } catch (error) {
      const statusCode = error.statusCode ?? 400;
      const message = error.publicMessage ?? parsePostError(error);
      return res.status(statusCode).json({ ok: false, error: message });
    }
  });

  router.post('/', (req, res) => {
    try {
      const payload = postBodySchema.parse(req.body);
      const post = postsService.createPost(payload);
      return res.status(201).json({ ok: true, post });
    } catch (error) {
      const statusCode = error.statusCode ?? 400;
      const message = error.publicMessage ?? parsePostError(error);
      return res.status(statusCode).json({ ok: false, error: message });
    }
  });

  router.put('/:id', (req, res) => {
    try {
      const { id } = postIdParamSchema.parse(req.params);
      const payload = postBodySchema.parse(req.body);
      const post = postsService.updatePost(id, payload);
      if (!post) {
        return res.status(404).json({ ok: false, error: 'Post not found' });
      }

      return res.json({ ok: true, post });
    } catch (error) {
      const statusCode = error.statusCode ?? 400;
      const message = error.publicMessage ?? parsePostError(error);
      return res.status(statusCode).json({ ok: false, error: message });
    }
  });

  router.delete('/:id', (req, res) => {
    try {
      const { id } = postIdParamSchema.parse(req.params);
      postsService.deletePost(id);
      return res.json({ ok: true });
    } catch (error) {
      const statusCode = error.statusCode ?? 400;
      const message = error.publicMessage ?? parsePostError(error);
      return res.status(statusCode).json({ ok: false, error: message });
    }
  });

  return router;
}

export function createPublicPostsRouter(options) {
  const { postsService } = options;
  const router = Router();

  router.get('/', (req, res) => {
    try {
      const query = publicListQuerySchema.parse(req.query);
      const posts = postsService.listPublicPosts(query);
      return res.json({ ok: true, posts, page: query.page, limit: query.limit });
    } catch (error) {
      const statusCode = error.statusCode ?? 400;
      const message = error.publicMessage ?? parsePostError(error);
      return res.status(statusCode).json({ ok: false, error: message });
    }
  });

  router.get('/:slug', (req, res) => {
    try {
      const { slug } = postSlugParamSchema.parse(req.params);
      const post = postsService.getPublicPostBySlug(slug);
      if (!post) {
        return res.status(404).json({ ok: false, error: 'Post not found' });
      }

      return res.json({ ok: true, post });
    } catch (error) {
      const statusCode = error.statusCode ?? 400;
      const message = error.publicMessage ?? parsePostError(error);
      return res.status(statusCode).json({ ok: false, error: message });
    }
  });

  return router;
}
