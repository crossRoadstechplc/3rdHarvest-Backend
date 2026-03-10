import crypto from 'crypto';

const OTP_EXPIRES_MS = 10 * 60 * 1000;
const SITE_TOKEN_TTL_MS = 2 * 60 * 60 * 1000;
const MAX_OTP_ATTEMPTS = 8;

function defaultGenerateOTP() {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

function hashCode(code) {
  return crypto.createHash('sha256').update(code).digest('hex');
}

function badRequest(message) {
  const error = new Error(message);
  error.statusCode = 400;
  error.publicMessage = message;
  return error;
}

export function createAuthService(options) {
  const {
    otpRepository,
    mailer,
    leadsService,
    signSiteToken,
    generateOTP = defaultGenerateOTP,
    now = () => Date.now()
  } = options;

  return {
    async requestCode(email) {
      const otp = generateOTP();

      otpRepository.save(email, {
        codeHash: hashCode(otp),
        expiresAt: now() + OTP_EXPIRES_MS,
        attempts: 0,
        createdAt: now()
      });

      try {
        await mailer.sendOTP(email, otp);
      } catch {
        otpRepository.delete(email);
        const error = new Error('Failed to send email');
        error.statusCode = 500;
        error.publicMessage = 'Failed to send email';
        throw error;
      }
    },

    verifyCode(email, code) {
      const record = otpRepository.findByEmail(email);
      if (!record) {
        throw badRequest('No OTP requested');
      }

      if (record.expiresAt < now()) {
        otpRepository.delete(email);
        throw badRequest('OTP expired');
      }

      if (record.attempts >= MAX_OTP_ATTEMPTS) {
        otpRepository.delete(email);
        throw badRequest('Too many attempts');
      }

      if (hashCode(code) !== record.codeHash) {
        otpRepository.incrementAttempts(email);
        throw badRequest('Invalid code');
      }

      otpRepository.delete(email);
      leadsService.verifyLeadEmail(email);

      const token = signSiteToken({ email });
      const expiresAt = now() + SITE_TOKEN_TTL_MS;

      return { token, expiresAt };
    }
  };
}
