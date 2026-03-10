function normalizeBaseUrl(baseUrl) {
  return String(baseUrl ?? '').replace(/\/+$/, '');
}

function validationError(message) {
  const error = new Error(message);
  error.statusCode = 400;
  error.publicMessage = message;
  return error;
}

export function createNewsletterService(repository, options = {}) {
  const {
    mailer,
    signUnsubscribeToken = () => '',
    verifyToken = () => ({}),
    unsubscribeBaseUrl = ''
  } = options;

  const normalizedBaseUrl = normalizeBaseUrl(unsubscribeBaseUrl);

  return {
    async subscribeToNewsletter(email, source) {
      const subscription = repository.subscribe(email, source ?? null);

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
      return repository.unsubscribe(email);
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

      return repository.unsubscribe(payload.email);
    },
    getNewsletterSubscriptions() {
      return repository.listSubscriptions();
    },
    getSubscribedNewsletterEmails() {
      return repository.listSubscribedEmails();
    }
  };
}
