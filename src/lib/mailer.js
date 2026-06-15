import nodemailer from 'nodemailer';

function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function createMailer(env) {
  const transporter = nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure: env.SMTP_PORT === 465,
    auth: {
      user: env.SMTP_USER,
      pass: env.SMTP_PASS
    }
  });

  return {
    async sendOTP(email, otp) {
      return transporter.sendMail({
        from: env.FROM_EMAIL,
        to: email,
        name: '3rd Harvest',
        subject: 'Your 3rd Harvest OTP code',
        text: `Your email was used to access the 3rd Harvest website. Your OTP code is: ${otp}. It expires in 10 minutes.`,
        html: `
          <div style="font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; color: #111; padding: 24px;">
            <h2 style="margin-top: 0;">Your 3rd Harvest Sign-In Code</h2>
            <p>Use the code below to complete your sign-in. It expires in <strong>10 minutes</strong>.</p>
            <div style="margin: 24px 0; padding: 16px; background: #f5f7ff; border-radius: 12px; display: inline-block;">
              <span style="font-size: 28px; letter-spacing: 2px; font-weight: 700; color: #1f3a93;">${otp}</span>
            </div>
            <p style="margin-top: 0;">If you did not request this code, you can safely ignore this email.</p>
          </div>
        `
      });
    },

    async sendNewsletterSubscription(email, unsubscribeUrl) {
      return transporter.sendMail({
        from: env.FROM_EMAIL,
        to: email,
        name: '3rd Harvest',
        subject: 'You are subscribed to 3rd Harvest newsletter',
        text: `Thanks for subscribing to 3rd Harvest newsletter updates. To unsubscribe at any time, open: ${unsubscribeUrl}`,
        html: `
          <div style="font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; color: #111; padding: 24px;">
            <h2 style="margin-top: 0;">Thanks for subscribing</h2>
            <p>You are now subscribed to 3rd Harvest newsletter updates.</p>
            <p>If you no longer want these emails, you can unsubscribe at any time:</p>
            <p>
              <a href="${unsubscribeUrl}" style="display: inline-block; padding: 10px 14px; border-radius: 8px; background: #1f3a93; color: #fff; text-decoration: none;">
                Unsubscribe
              </a>
            </p>
          </div>
        `
      });
    },

    async sendNewsletterPostPublished(email, payload) {
      const { title, excerpt, postUrl, unsubscribeUrl } = payload;
      const safeTitle = escapeHtml(title);
      const safeExcerptText = excerpt ? String(excerpt).trim() : '';
      const safeExcerpt = safeExcerptText ? `\n\n${safeExcerptText}` : '';
      const safeExcerptHtml = safeExcerptText ? escapeHtml(safeExcerptText) : '';

      return transporter.sendMail({
        from: env.FROM_EMAIL,
        to: email,
        name: '3rd Harvest',
        subject: `New insight from 3rd Harvest: ${title}`,
        text: `A new 3rd Harvest update is available: ${title}${safeExcerpt}\n\nRead the full update: ${postUrl}\n\nUnsubscribe: ${unsubscribeUrl}`,
        html: `
          <div style="background:#f3f5f7; padding:24px; font-family:Arial, Helvetica, sans-serif; color:#0f172a;">
            <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="max-width:640px; margin:0 auto; background:#ffffff; border:1px solid #e2e8f0; border-radius:14px; overflow:hidden;">
              <tr>
                <td style="background:#0f766e; color:#ffffff; padding:18px 24px;">
                  <div style="font-size:12px; letter-spacing:1px; text-transform:uppercase; opacity:0.9;">3rd Harvest</div>
                  <h2 style="margin:6px 0 0; font-size:22px; line-height:1.2;">New Insight Published</h2>
                </td>
              </tr>
              <tr>
                <td style="padding:24px;">
                  <h3 style="margin:0 0 12px; font-size:20px; line-height:1.35; color:#0f172a;">${safeTitle}</h3>
                  ${safeExcerptHtml ? `<p style="margin:0 0 18px; color:#334155; line-height:1.6;">${safeExcerptHtml}</p>` : ''}
                  <p style="margin:0 0 22px;">
                    <a href="${postUrl}" style="display:inline-block; padding:12px 18px; border-radius:10px; background:#0f766e; color:#ffffff; font-weight:600; text-decoration:none;">
                      Read Full Insight
                    </a>
                  </p>
                  <p style="margin:0; font-size:13px; color:#64748b; line-height:1.5;">
                    Prefer not to receive these emails?
                    <a href="${unsubscribeUrl}" style="color:#0f766e; text-decoration:underline;">Unsubscribe here</a>.
                  </p>
                </td>
              </tr>
            </table>
            <p style="max-width:640px; margin:12px auto 0; color:#94a3b8; font-size:12px; line-height:1.4;">
              You are receiving this email because you subscribed to 3rd Harvest newsletter updates.
            </p>
            <p style="max-width:640px; margin:4px auto 0; color:#94a3b8; font-size:12px;">
              If the button does not work, open this link: <a href="${postUrl}" style="color:#0f766e;">${postUrl}</a>
            </p>
          </div>
        `
      });
    },

    async sendContactForm({ name, email, message, inboxEmail }) {
      const safeName = escapeHtml(name);
      const safeEmail = escapeHtml(email);
      const safeMessage = escapeHtml(message);

      return transporter.sendMail({
        from: env.FROM_EMAIL,
        to: inboxEmail,
        replyTo: email,
        subject: `Contact form: ${name}`,
        text: `Name: ${name}\nEmail: ${email}\n\n${message}`,
        html: `
          <div style="font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; color: #111; padding: 24px;">
            <h2 style="margin-top: 0;">New contact form submission</h2>
            <p><strong>Name:</strong> ${safeName}</p>
            <p><strong>Email:</strong> ${safeEmail}</p>
            <p style="white-space: pre-wrap; line-height: 1.6;">${safeMessage}</p>
          </div>
        `
      });
    }
  };
}
