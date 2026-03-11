function normalizeBaseUrl(baseUrl) {
  return String(baseUrl ?? '').replace(/\/+$/, '');
}

function resolvePublicPostBaseUrl(postBaseUrl, siteBaseUrl) {
  const normalizedPostBaseUrl = normalizeBaseUrl(postBaseUrl);
  const normalizedSiteBaseUrl = normalizeBaseUrl(siteBaseUrl);

  if (normalizedPostBaseUrl.includes('/api/posts')) {
    if (normalizedSiteBaseUrl) {
      return `${normalizedSiteBaseUrl}/insights`;
    }

    return normalizedPostBaseUrl.replace(/\/api\/posts$/, '/insights');
  }

  if (normalizedPostBaseUrl) {
    return normalizedPostBaseUrl;
  }

  return normalizedSiteBaseUrl ? `${normalizedSiteBaseUrl}/insights` : '';
}

function normalizeEmail(email) {
  return String(email ?? '').trim().toLowerCase();
}

function validationError(message) {
  const error = new Error(message);
  error.statusCode = 400;
  error.publicMessage = message;
  return error;
}

function notFoundError(message) {
  const error = new Error(message);
  error.statusCode = 404;
  error.publicMessage = message;
  return error;
}

export function createNewsletterService(repository, options = {}) {
  const {
    mailer,
    signUnsubscribeToken = () => '',
    verifyToken = () => ({}),
    unsubscribeBaseUrl = '',
    siteBaseUrl = '',
    postBaseUrl = ''
  } = options;

  const normalizedBaseUrl = normalizeBaseUrl(unsubscribeBaseUrl);
  const normalizedPostBaseUrl = resolvePublicPostBaseUrl(postBaseUrl, siteBaseUrl);

  return {
    async subscribeToNewsletter(email, source) {
      const normalizedEmail = normalizeEmail(email);
      const subscription = repository.subscribe(normalizedEmail, source ?? null);

      if (mailer?.sendNewsletterSubscription && normalizedBaseUrl) {
        const token = signUnsubscribeToken({
          type: 'newsletter_unsubscribe',
          email: subscription.email
        });
        const unsubscribeUrl = `${normalizedBaseUrl}/api/newsletter/unsubscribe?token=${encodeURIComponent(token)}`;
        await mailer.sendNewsletterSubscription(subscription.email, unsubscribeUrl);
      }

      return subscription;
    },
    unsubscribeFromNewsletter(email) {
      return repository.unsubscribe(normalizeEmail(email));
    },
    unsubscribeByToken(token) {
      let payload;
      try {
        payload = verifyToken(token);
      } catch {
        throw validationError('Invalid unsubscribe token');
      }

      if (!payload || payload.type !== 'newsletter_unsubscribe' || typeof payload.email !== 'string') {
        throw validationError('Invalid unsubscribe token');
      }

      const unsubscribed = repository.unsubscribe(normalizeEmail(payload.email));
      if (!unsubscribed) {
        throw notFoundError('Subscription not found');
      }

      return unsubscribed;
    },
    getNewsletterSubscriptions() {
      return repository.listSubscriptions();
    },
    getSubscribedNewsletterEmails() {
      return repository.listSubscribedEmails();
    },
    async notifySubscribersForPost(post) {
      if (!post || post.status !== 'published' || !post.id || !post.slug) {
        return { sent: 0 };
      }

      if (!mailer?.sendNewsletterPostPublished || !normalizedBaseUrl || !normalizedPostBaseUrl) {
        return { sent: 0 };
      }

      const emails = repository.listSubscribersForPostNotification(post.id);
      let sent = 0;

      for (const email of emails) {
        const token = signUnsubscribeToken({
          type: 'newsletter_unsubscribe',
          email
        });
        const unsubscribeUrl = `${normalizedBaseUrl}/api/newsletter/unsubscribe?token=${encodeURIComponent(token)}`;
        const postUrl = `${normalizedPostBaseUrl}/${encodeURIComponent(post.slug)}`;

        await mailer.sendNewsletterPostPublished(email, {
          title: post.title,
          excerpt: post.excerpt ?? '',
          postUrl,
          unsubscribeUrl
        });
        repository.markPostNotified(post.id, email);
        sent += 1;
      }

      return { sent };
    }
  };
}
