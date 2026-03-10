import express from 'express';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import path from 'path';
import { env as loadedEnv } from './config/env.js';
import { createDb } from './db/index.js';
import { createMailer } from './lib/mailer.js';
import {
  signAdminToken,
  signSiteToken,
  signNewsletterUnsubscribeToken,
  verifyToken
} from './lib/jwt.js';
import { createRequireAdmin } from './middleware/requireAdmin.js';
import { errorHandler } from './middleware/errorHandler.js';
import { createLeadsRepository } from './modules/leads/leads.repository.js';
import { createLeadsService } from './modules/leads/leads.service.js';
import { createAuthService } from './modules/auth/auth.service.js';
import { createAuthRouter } from './modules/auth/auth.routes.js';
import { createInMemoryOtpRepository } from './modules/auth/auth.repository.js';
import { createAdminService } from './modules/admin/admin.service.js';
import { createAdminRouter } from './modules/admin/admin.routes.js';
import { createCategoriesRepository } from './modules/cms/categories/categories.repository.js';
import { createCategoriesService } from './modules/cms/categories/categories.service.js';
import {
  createAdminCategoriesRouter,
  createPublicCategoriesRouter
} from './modules/cms/categories/categories.routes.js';
import { createTagsRepository } from './modules/cms/tags/tags.repository.js';
import { createTagsService } from './modules/cms/tags/tags.service.js';
import { createAdminTagsRouter, createPublicTagsRouter } from './modules/cms/tags/tags.routes.js';
import { createAuthorsRepository } from './modules/cms/authors/authors.repository.js';
import { createAuthorsService } from './modules/cms/authors/authors.service.js';
import {
  createAdminAuthorsRouter,
  createPublicAuthorsRouter
} from './modules/cms/authors/authors.routes.js';
import { createPostsRepository } from './modules/cms/posts/posts.repository.js';
import { createPostsService } from './modules/cms/posts/posts.service.js';
import { createAdminPostsRouter, createPublicPostsRouter } from './modules/cms/posts/posts.routes.js';
import { createNewsletterRepository } from './modules/newsletter/newsletter.repository.js';
import { createNewsletterService } from './modules/newsletter/newsletter.service.js';
import {
  createNewsletterPublicRouter,
  createNewsletterAdminRouter
} from './modules/newsletter/newsletter.routes.js';
import { createMediaRepository } from './modules/media/media.repository.js';
import { createMediaService } from './modules/media/media.service.js';
import { createMediaRouter } from './modules/media/media.routes.js';

export function createApp(options = {}) {
  const env = { ...loadedEnv, ...(options.env ?? {}) };
  const db = options.db ?? createDb({ dbPath: env.DATABASE_PATH });
  const mailer = options.mailer ?? createMailer(env);

  const leadsRepository = createLeadsRepository(db);
  const leadsService = createLeadsService(leadsRepository);

  const categoriesRepository = createCategoriesRepository(db);
  const categoriesService = createCategoriesService(categoriesRepository);

  const tagsRepository = createTagsRepository(db);
  const tagsService = createTagsService(tagsRepository);

  const authorsRepository = createAuthorsRepository(db);
  const authorsService = createAuthorsService(authorsRepository);

  const newsletterRepository = createNewsletterRepository(db);
  const newsletterService = createNewsletterService(newsletterRepository, {
    mailer,
    signUnsubscribeToken: (payload) =>
      signNewsletterUnsubscribeToken(payload, 60 * 60 * 24 * 30, env.JWT_SECRET),
    verifyToken: (token) => verifyToken(token, env.JWT_SECRET),
    unsubscribeBaseUrl: env.PUBLIC_API_BASE_URL,
    postBaseUrl: env.PUBLIC_POST_BASE_URL
  });

  const postsRepository = createPostsRepository(db);
  const postsService = createPostsService(postsRepository, {
    onPostPublished: (post) => newsletterService.notifySubscribersForPost(post)
  });

  const mediaRepository = createMediaRepository(db);
  const mediaService = createMediaService(mediaRepository, { uploadsDir: env.UPLOADS_DIR });

  const otpRepository = options.otpRepository ?? createInMemoryOtpRepository(options.otpStore);

  const authService = createAuthService({
    otpRepository,
    mailer,
    leadsService,
    signSiteToken: (payload) => signSiteToken(payload, env.JWT_SECRET),
    generateOTP: options.generateOTP,
    now: options.now
  });

  const adminService = createAdminService({
    adminPassword: env.ADMIN_PASSWORD,
    adminTokenTtlSeconds: env.ADMIN_TOKEN_TTL_SECONDS,
    signAdminToken: (payload, ttlSeconds) => signAdminToken(payload, ttlSeconds, env.JWT_SECRET)
  });

  const requireAdmin = createRequireAdmin(env);
  const allowOrigins = Array.isArray(env.APP_ORIGIN) ? env.APP_ORIGIN : null;

  const app = express();
  app.use(express.json());
  app.use('/uploads', express.static(path.resolve(env.UPLOADS_DIR)));
  app.use(
    cors({
      origin(origin, callback) {
        if (!allowOrigins || !origin) {
          return callback(null, true);
        }

        if (allowOrigins.includes(origin)) {
          return callback(null, true);
        }

        return callback(new Error('Not allowed by CORS'));
      },
      credentials: true
    })
  );

  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 100,
    message: { ok: false, error: 'Too many requests' }
  });

  const adminLoginLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 5,
    message: { ok: false, error: 'Too many login attempts' }
  });

  app.use('/api/auth', authLimiter);
  app.use(
    '/api/auth',
    createAuthRouter({
      authService,
      verifyToken: (token) => verifyToken(token, env.JWT_SECRET),
      requireAdmin,
      leadsService
    })
  );

  app.use('/api/admin/login', adminLoginLimiter);
  app.use('/api/admin', createAdminRouter({ adminService, requireAdmin, leadsService }));

  app.use('/api/admin/categories', createAdminCategoriesRouter({ categoriesService, requireAdmin }));
  app.use('/api/categories', createPublicCategoriesRouter({ categoriesService }));

  app.use('/api/admin/tags', createAdminTagsRouter({ tagsService, requireAdmin }));
  app.use('/api/tags', createPublicTagsRouter({ tagsService }));

  app.use('/api/admin/authors', createAdminAuthorsRouter({ authorsService, requireAdmin }));
  app.use('/api/authors', createPublicAuthorsRouter({ authorsService }));

  app.use('/api/admin/posts', createAdminPostsRouter({ postsService, requireAdmin }));
  app.use('/api/posts', createPublicPostsRouter({ postsService }));

  app.use('/api/newsletter', createNewsletterPublicRouter({ newsletterService }));
  app.use('/api/admin', createNewsletterAdminRouter({ newsletterService, requireAdmin }));
  app.use('/api/admin/uploads', createMediaRouter({ requireAdmin, mediaService }));

  app.use(errorHandler);

  return app;
}
