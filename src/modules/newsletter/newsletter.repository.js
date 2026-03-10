export function createNewsletterRepository(db) {
  const getByEmailStmt = db.prepare(`
    SELECT id, email, status, source, subscribed_at, unsubscribed_at
    FROM newsletter_subscriptions
    WHERE email = ?
  `);

  const insertStmt = db.prepare(`
    INSERT INTO newsletter_subscriptions (email, status, source)
    VALUES (?, 'subscribed', ?)
  `);

  const resubscribeStmt = db.prepare(`
    UPDATE newsletter_subscriptions
    SET status = 'subscribed',
        source = ?,
        subscribed_at = CURRENT_TIMESTAMP,
        unsubscribed_at = NULL
    WHERE email = ?
  `);

  const unsubscribeStmt = db.prepare(`
    UPDATE newsletter_subscriptions
    SET status = 'unsubscribed',
        unsubscribed_at = CURRENT_TIMESTAMP
    WHERE email = ?
  `);

  const listStmt = db.prepare(`
    SELECT id, email, status, source, subscribed_at, unsubscribed_at
    FROM newsletter_subscriptions
    ORDER BY subscribed_at DESC, id DESC
  `);

  const listSubscribedEmailsStmt = db.prepare(`
    SELECT email
    FROM newsletter_subscriptions
    WHERE status = 'subscribed'
    ORDER BY subscribed_at DESC, id DESC
  `);

  return {
    getSubscriptionByEmail(email) {
      return getByEmailStmt.get(email) ?? null;
    },

    subscribe(email, source = null) {
      const existing = getByEmailStmt.get(email);

      if (!existing) {
        insertStmt.run(email, source ?? null);
        return getByEmailStmt.get(email);
      }

      if (existing.status === 'unsubscribed') {
        resubscribeStmt.run(source ?? existing.source ?? null, email);
        return getByEmailStmt.get(email);
      }

      return existing;
    },

    unsubscribe(email) {
      const existing = getByEmailStmt.get(email);
      if (!existing) {
        return null;
      }

      unsubscribeStmt.run(email);
      return getByEmailStmt.get(email);
    },

    listSubscriptions() {
      return listStmt.all();
    },

    listSubscribedEmails() {
      return listSubscribedEmailsStmt.all().map((row) => row.email);
    }
  };
}
