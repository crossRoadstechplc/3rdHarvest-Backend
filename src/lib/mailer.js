import nodemailer from 'nodemailer';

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
      const safeExcerpt = excerpt ? `\n\n${excerpt}` : '';

      return transporter.sendMail({
        from: env.FROM_EMAIL,
        to: email,
        name: '3rd Harvest',
        subject: `New update: ${title}`,
        text: `A new 3rd Harvest post is available: ${title}${safeExcerpt}\n\nRead more: ${postUrl}\n\nUnsubscribe: ${unsubscribeUrl}`,
        html: `
          <div style="font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; color: #111; padding: 24px;">
            <h2 style="margin-top: 0;">New 3rd Harvest update</h2>
            <h3 style="margin-bottom: 8px;">${title}</h3>
            ${excerpt ? `<p style="margin-top: 0;">${excerpt}</p>` : ''}
            <p>
              <a href="${postUrl}" style="display: inline-block; padding: 10px 14px; border-radius: 8px; background: #1f3a93; color: #fff; text-decoration: none;">
                Read this post
              </a>
            </p>
            <p style="font-size: 13px; color: #666;">
              To unsubscribe from newsletter emails, <a href="${unsubscribeUrl}">click here</a>.
            </p>
          </div>
        `
      });
    }
  };
}
