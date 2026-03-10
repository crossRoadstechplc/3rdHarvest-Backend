export function createLeadsRepository(db) {
  const upsertStmt = db.prepare(`
    INSERT INTO verified_emails (email, first_verified_at, last_verified_at, verify_count)
    VALUES (@email, @now, @now, 1)
    ON CONFLICT(email) DO UPDATE SET
      last_verified_at = excluded.last_verified_at,
      verify_count = verify_count + 1
  `);

  const listEmailsStmt = db.prepare(`
    SELECT email FROM verified_emails
    ORDER BY last_verified_at DESC, id DESC
  `);

  const listRecordsStmt = db.prepare(`
    SELECT id, email, first_verified_at, last_verified_at, verify_count
    FROM verified_emails
    ORDER BY last_verified_at DESC, id DESC
  `);

  return {
    upsertVerifiedEmail(email, now = new Date().toISOString()) {
      upsertStmt.run({ email, now });
    },
    listVerifiedEmails() {
      return listEmailsStmt.all().map((row) => row.email);
    },
    listVerifiedEmailRecords() {
      return listRecordsStmt.all();
    }
  };
}
