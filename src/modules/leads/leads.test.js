import { describe, expect, it } from 'vitest';
import { createDb } from '../../db/index.js';
import { createLeadsRepository } from './leads.repository.js';
import { createLeadsService } from './leads.service.js';

describe('leads module', () => {
  it('first insert creates record', () => {
    const db = createDb({ dbPath: ':memory:' });
    const repository = createLeadsRepository(db);

    repository.upsertVerifiedEmail('first@example.com', '2026-03-09T00:00:00.000Z');

    const row = db
      .prepare('SELECT email, verify_count FROM verified_emails WHERE email = ?')
      .get('first@example.com');

    expect(row.email).toBe('first@example.com');
    expect(row.verify_count).toBe(1);

    db.close();
  });

  it('second insert on same email increments verify_count', () => {
    const db = createDb({ dbPath: ':memory:' });
    const repository = createLeadsRepository(db);

    repository.upsertVerifiedEmail('same@example.com', '2026-03-09T00:00:00.000Z');
    repository.upsertVerifiedEmail('same@example.com', '2026-03-09T01:00:00.000Z');

    const row = db
      .prepare('SELECT first_verified_at, last_verified_at, verify_count FROM verified_emails WHERE email = ?')
      .get('same@example.com');

    expect(row.first_verified_at).toBe('2026-03-09T00:00:00.000Z');
    expect(row.last_verified_at).toBe('2026-03-09T01:00:00.000Z');
    expect(row.verify_count).toBe(2);

    db.close();
  });

  it('listVerifiedEmails returns strings only', () => {
    const db = createDb({ dbPath: ':memory:' });
    const repository = createLeadsRepository(db);
    const service = createLeadsService(repository);

    repository.upsertVerifiedEmail('a@example.com', '2026-03-09T00:00:00.000Z');
    repository.upsertVerifiedEmail('b@example.com', '2026-03-09T01:00:00.000Z');

    const list = service.getVerifiedEmailStrings();

    expect(list).toEqual(['b@example.com', 'a@example.com']);
    expect(typeof list[0]).toBe('string');

    db.close();
  });

  it('listVerifiedEmailRecords returns full objects', () => {
    const db = createDb({ dbPath: ':memory:' });
    const repository = createLeadsRepository(db);
    const service = createLeadsService(repository);

    repository.upsertVerifiedEmail('record@example.com', '2026-03-09T00:00:00.000Z');

    const records = service.getVerifiedLeadRecords();

    expect(records).toHaveLength(1);
    expect(records[0]).toMatchObject({
      email: 'record@example.com',
      first_verified_at: '2026-03-09T00:00:00.000Z',
      last_verified_at: '2026-03-09T00:00:00.000Z',
      verify_count: 1
    });
    expect(records[0].id).toBeTypeOf('number');

    db.close();
  });
});
