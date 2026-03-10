import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { signAdminToken, verifyToken } from '../../lib/jwt.js';
import { createTestApp } from '../../../tests/helpers/testApp.js';

function adminAuth() {
  const token = signAdminToken({ role: 'admin' }, 300, 'test-secret');
  return { Authorization: `Bearer ${token}` };
}

describe('newsletter routes', () => {
  it('subscribe new email', async () => {
    const { app, db, sentNewsletterEmails } = createTestApp();

    const response = await request(app)
      .post('/api/newsletter/subscribe')
      .send({ email: 'newsletter@example.com', source: 'homepage-newsletter' });

    const row = db
      .prepare('SELECT email, status, source FROM newsletter_subscriptions WHERE email = ?')
      .get('newsletter@example.com');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ ok: true });
    expect(row.email).toBe('newsletter@example.com');
    expect(row.status).toBe('subscribed');
    expect(sentNewsletterEmails).toHaveLength(1);
    expect(sentNewsletterEmails[0].email).toBe('newsletter@example.com');
    expect(sentNewsletterEmails[0].unsubscribeUrl).toContain('/api/newsletter/unsubscribe?token=');

    db.close();
  });

  it('subscribe existing subscribed email (no duplicate)', async () => {
    const { app, db } = createTestApp();

    await request(app)
      .post('/api/newsletter/subscribe')
      .send({ email: 'dup@example.com', source: 'homepage-newsletter' });

    await request(app)
      .post('/api/newsletter/subscribe')
      .send({ email: 'dup@example.com', source: 'footer-newsletter' });

    const rows = db
      .prepare('SELECT id, email, status FROM newsletter_subscriptions WHERE email = ?')
      .all('dup@example.com');

    expect(rows).toHaveLength(1);
    expect(rows[0].status).toBe('subscribed');

    db.close();
  });

  it('resubscribe previously unsubscribed email', async () => {
    const { app, db } = createTestApp();

    await request(app)
      .post('/api/newsletter/subscribe')
      .send({ email: 'resub@example.com', source: 'homepage-newsletter' });

    await request(app)
      .post('/api/newsletter/unsubscribe')
      .send({ email: 'resub@example.com' });

    await request(app)
      .post('/api/newsletter/subscribe')
      .send({ email: 'resub@example.com', source: 'insights-page' });

    const row = db
      .prepare('SELECT email, status, source, unsubscribed_at FROM newsletter_subscriptions WHERE email = ?')
      .get('resub@example.com');

    expect(row.status).toBe('subscribed');
    expect(row.source).toBe('insights-page');
    expect(row.unsubscribed_at).toBeNull();

    db.close();
  });

  it('unsubscribe email', async () => {
    const { app, db } = createTestApp();

    await request(app)
      .post('/api/newsletter/subscribe')
      .send({ email: 'unsub@example.com' });

    const response = await request(app)
      .post('/api/newsletter/unsubscribe')
      .send({ email: 'unsub@example.com' });

    const row = db
      .prepare('SELECT email, status, unsubscribed_at FROM newsletter_subscriptions WHERE email = ?')
      .get('unsub@example.com');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ ok: true });
    expect(row.status).toBe('unsubscribed');
    expect(row.unsubscribed_at).toBeTruthy();

    db.close();
  });

  it('unsubscribe by token link click', async () => {
    const { app, db, sentNewsletterEmails } = createTestApp();

    await request(app)
      .post('/api/newsletter/subscribe')
      .send({ email: 'click-unsub@example.com' });

    const unsubscribeUrl = sentNewsletterEmails[0].unsubscribeUrl;
    const token = new URL(unsubscribeUrl).searchParams.get('token');
    expect(token).toBeTruthy();

    const response = await request(app)
      .get('/api/newsletter/unsubscribe')
      .query({ token });

    const row = db
      .prepare('SELECT email, status, unsubscribed_at FROM newsletter_subscriptions WHERE email = ?')
      .get('click-unsub@example.com');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ ok: true });
    expect(row.status).toBe('unsubscribed');
    expect(row.unsubscribed_at).toBeTruthy();

    db.close();
  });

  it('unsubscribe by token works even with mixed-case stored email', async () => {
    const { app, db, sentNewsletterEmails } = createTestApp();

    await request(app)
      .post('/api/newsletter/subscribe')
      .send({ email: 'Mixed.Case@Example.com' });

    const unsubscribeUrl = sentNewsletterEmails[0].unsubscribeUrl;
    const token = new URL(unsubscribeUrl).searchParams.get('token');

    const response = await request(app)
      .get('/api/newsletter/unsubscribe')
      .query({ token });

    const row = db
      .prepare('SELECT email, status FROM newsletter_subscriptions WHERE LOWER(email) = LOWER(?)')
      .get('mixed.case@example.com');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ ok: true });
    expect(row.status).toBe('unsubscribed');

    db.close();
  });

  it('reject invalid unsubscribe token', async () => {
    const { app, db } = createTestApp();

    const response = await request(app)
      .get('/api/newsletter/unsubscribe')
      .query({ token: 'invalid-token' });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ ok: false, error: 'Invalid unsubscribe token' });

    db.close();
  });

  it('returns not found for token with no matching subscription', async () => {
    const { app, db } = createTestApp();
    const token = signAdminToken(
      { type: 'newsletter_unsubscribe', email: 'missing@example.com' },
      300,
      'test-secret'
    );

    const response = await request(app)
      .get('/api/newsletter/unsubscribe')
      .query({ token });

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ ok: false, error: 'Subscription not found' });

    db.close();
  });

  it('invalid email rejected', async () => {
    const { app, db } = createTestApp();

    const response = await request(app)
      .post('/api/newsletter/subscribe')
      .send({ email: 'bad-email' });

    expect(response.status).toBe(400);
    expect(response.body.ok).toBe(false);

    db.close();
  });

  it('admin list endpoint protected', async () => {
    const { app, db } = createTestApp();

    const response = await request(app).get('/api/admin/newsletter-subscriptions');

    expect(response.status).toBe(401);
    expect(response.body).toEqual({ ok: false, error: 'Unauthorized' });

    db.close();
  });

  it('admin list endpoint returns subscriptions', async () => {
    const { app, db } = createTestApp();

    await request(app)
      .post('/api/newsletter/subscribe')
      .send({ email: 'a@example.com', source: 'homepage-newsletter' });

    const response = await request(app)
      .get('/api/admin/newsletter-subscriptions')
      .set(adminAuth());

    expect(response.status).toBe(200);
    expect(response.body.ok).toBe(true);
    expect(Array.isArray(response.body.subscriptions)).toBe(true);
    expect(response.body.subscriptions[0]).toHaveProperty('email');
    expect(response.body.subscriptions[0]).toHaveProperty('status');
    expect(response.body.subscriptions[0]).toHaveProperty('subscribed_at');

    db.close();
  });

  it('newsletter email-only export endpoint is admin-protected', async () => {
    const { app, db } = createTestApp();

    const response = await request(app).get('/api/admin/newsletter-subscriptions/emails');

    expect(response.status).toBe(401);
    expect(response.body).toEqual({ ok: false, error: 'Unauthorized' });

    db.close();
  });

  it('newsletter email-only export endpoint returns only subscribed emails', async () => {
    const { app, db } = createTestApp();

    await request(app)
      .post('/api/newsletter/subscribe')
      .send({ email: 'subscribed@example.com', source: 'homepage-newsletter' });

    await request(app)
      .post('/api/newsletter/subscribe')
      .send({ email: 'unsubscribed@example.com', source: 'footer-newsletter' });

    await request(app)
      .post('/api/newsletter/unsubscribe')
      .send({ email: 'unsubscribed@example.com' });

    const response = await request(app)
      .get('/api/admin/newsletter-subscriptions/emails')
      .set(adminAuth());

    expect(response.status).toBe(200);
    expect(response.body.ok).toBe(true);
    expect(Array.isArray(response.body.emails)).toBe(true);
    expect(response.body.emails).toContain('subscribed@example.com');
    expect(response.body.emails).not.toContain('unsubscribed@example.com');
    expect(typeof response.body.emails[0]).toBe('string');

    db.close();
  });

  it('unsubscribe link token payload contains email and purpose', async () => {
    const { app, db, sentNewsletterEmails } = createTestApp();

    await request(app)
      .post('/api/newsletter/subscribe')
      .send({ email: 'token-check@example.com' });

    const unsubscribeUrl = sentNewsletterEmails[0].unsubscribeUrl;
    const token = new URL(unsubscribeUrl).searchParams.get('token');
    const payload = verifyToken(token, 'test-secret');

    expect(payload.email).toBe('token-check@example.com');
    expect(payload.type).toBe('newsletter_unsubscribe');

    db.close();
  });
});
