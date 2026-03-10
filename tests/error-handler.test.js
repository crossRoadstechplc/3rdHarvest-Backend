import express from 'express';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { errorHandler } from '../src/middleware/errorHandler.js';

function buildApp(handler) {
  const app = express();
  app.get('/x', handler);
  app.use(errorHandler);
  return app;
}

describe('error handler', () => {
  it('maps zod errors to 400', async () => {
    const app = buildApp((req, res, next) => {
      const schema = z.object({ id: z.string().uuid() });
      try {
        schema.parse({ id: 'bad-id' });
      } catch (err) {
        next(err);
      }
    });

    const response = await request(app).get('/x');
    expect(response.status).toBe(400);
    expect(response.body.ok).toBe(false);
  });

  it('maps unique constraint errors to 409', async () => {
    const app = buildApp((req, res, next) => {
      const err = new Error('UNIQUE constraint failed: posts.slug');
      err.code = 'SQLITE_CONSTRAINT_UNIQUE';
      next(err);
    });

    const response = await request(app).get('/x');
    expect(response.status).toBe(409);
    expect(response.body).toEqual({ ok: false, error: 'Resource already exists' });
  });

  it('maps generic errors to 500', async () => {
    const app = buildApp((req, res, next) => {
      next(new Error('boom'));
    });

    const response = await request(app).get('/x');
    expect(response.status).toBe(500);
    expect(response.body).toEqual({ ok: false, error: 'Internal server error' });
  });
});
