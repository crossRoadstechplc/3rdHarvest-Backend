import { createApp } from '../../src/app.js';
import { createTestDb } from './testDb.js';

export function createTestApp(options = {}) {
  const db = options.db ?? createTestDb();
  const sentOtps = [];
  const sentNewsletterEmails = [];
  const sentNewsletterPostEmails = [];
  const sentContactEmails = [];
  const defaultEnv = {
    NODE_ENV: 'test',
    JWT_SECRET: 'test-secret',
    ADMIN_PASSWORD: 'admin-pass',
    ADMIN_TOKEN_TTL_SECONDS: 7200,
    USER_SESSION_TTL_SECONDS: 14400,
    CONTACT_INBOX_EMAIL: 'info@3rdharvest.org',
    APP_ORIGIN: true,
    DATABASE_PATH: './data/test.db',
    PUBLIC_API_BASE_URL: 'http://localhost:3001',
    PUBLIC_SITE_BASE_URL: 'http://localhost:8080',
    PUBLIC_POST_BASE_URL: 'http://localhost:8080/insights',
    UPLOADS_DIR: './uploads-test'
  };

  const app = createApp({
    db,
    env: { ...defaultEnv, ...(options.env ?? {}) },
    mailer: {
      async sendOTP(email, otp) {
        sentOtps.push({ email, otp });
      },
      async sendNewsletterSubscription(email, unsubscribeUrl) {
        sentNewsletterEmails.push({ email, unsubscribeUrl });
      },
      async sendNewsletterPostPublished(email, payload) {
        sentNewsletterPostEmails.push({ email, ...payload });
      },
      async sendContactForm({ name, email, message, inboxEmail }) {
        sentContactEmails.push({ name, email, message, inboxEmail });
      }
    },
    generateOTP: options.generateOTP ?? (() => '123456'),
    now: options.now
  });

  return { app, db, sentOtps, sentNewsletterEmails, sentNewsletterPostEmails, sentContactEmails };
}
