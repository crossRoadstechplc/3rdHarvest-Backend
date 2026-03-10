export function createNewsletterRepository(db) {
  const getByEmailStmt = db.prepare(`
    SELECT id, email, status, source, subscribed_at, unsubscribed_at
    FROM newsletter_subscriptions
    WHERE LOWER(email) = LOWER(?)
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
    WHERE LOWER(email) = LOWER(?)
  `);

  const unsubscribeStmt = db.prepare(`
    UPDATE newsletter_subscriptions
    SET status = 'unsubscribed',
        unsubscribed_at = CURRENT_TIMESTAMP
    WHERE LOWER(email) = LOWER(?)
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

  const listSubscribersForPostNotificationStmt = db.prepare(`
    SELECT ns.email
    FROM newsletter_subscriptions ns
    WHERE ns.status = 'subscribed'
      AND NOT EXISTS (
        SELECT 1
        FROM newsletter_post_notifications npn
        WHERE npn.post_id = @post_id
          AND LOWER(npn.email) = LOWER(ns.email)
      )
    ORDER BY ns.subscribed_at DESC, ns.id DESC
  `);

  const markPostNotifiedStmt = db.prepare(`
    INSERT OR IGNORE INTO newsletter_post_notifications (post_id, email)
    VALUES (?, ?)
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
    },

    listSubscribersForPostNotification(postId) {
      return listSubscribersForPostNotificationStmt.all({ post_id: postId }).map((row) => row.email);
    },

    markPostNotified(postId, email) {
      markPostNotifiedStmt.run(postId, email);
    }
  };
}
