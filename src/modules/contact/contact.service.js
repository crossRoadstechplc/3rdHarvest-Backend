export function createContactService(options) {
  const { mailer, inboxEmail } = options;

  return {
    async submitContactForm({ name, email, message }) {
      try {
        await mailer.sendContactForm({ name, email, message, inboxEmail });
      } catch {
        const error = new Error('Failed to send email');
        error.statusCode = 500;
        error.publicMessage = 'Failed to send email';
        throw error;
      }
    }
  };
}
