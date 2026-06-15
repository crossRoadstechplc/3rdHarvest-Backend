import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createTestApp } from './helpers/testApp.js';

describe('contact routes', () => {
  it('accepts valid contact form submissions', async () => {
    const { app, db, sentContactEmails } = createTestApp();

    const response = await request(app).post('/api/contact').send({
      name: 'Jane Doe',
      email: 'jane@example.com',
      message: 'Hello from the contact form.'
    });

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ ok: true });
    expect(sentContactEmails).toEqual([
      {
        name: 'Jane Doe',
        email: 'jane@example.com',
        message: 'Hello from the contact form.',
        inboxEmail: 'info@3rdharvest.org'
      }
    ]);

    db.close();
  });

  it('returns 400 for invalid contact form input', async () => {
    const { app, db } = createTestApp();

    const response = await request(app).post('/api/contact').send({
      name: '',
      email: 'not-an-email',
      message: ''
    });

    expect(response.status).toBe(400);
    expect(response.body.ok).toBe(false);
    expect(response.body.error).toBeTypeOf('string');

    db.close();
  });
});
