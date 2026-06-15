import crypto from 'crypto';
import { hashPassword, verifyPassword } from '../../lib/password.js';

const OTP_EXPIRES_MS = 10 * 60 * 1000;
const MAX_OTP_ATTEMPTS = 8;

function defaultGenerateOTP() {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

function hashCode(code) {
  return crypto.createHash('sha256').update(code).digest('hex');
}

function otpKey(email) {
  return `user-login:${email}`;
}

function badRequest(message) {
  const error = new Error(message);
  error.statusCode = 400;
  error.publicMessage = message;
  return error;
}

function unauthorized(message = 'Invalid credentials') {
  const error = new Error(message);
  error.statusCode = 401;
  error.publicMessage = message;
  return error;
}

function conflict(message) {
  const error = new Error(message);
  error.statusCode = 409;
  error.publicMessage = message;
  return error;
}

function notFound(message = 'User not found') {
  const error = new Error(message);
  error.statusCode = 404;
  error.publicMessage = message;
  return error;
}

function toPublicUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    is_active: Boolean(user.is_active),
    created_at: user.created_at,
    last_logged_in_at: user.last_logged_in_at ?? null
  };
}

export function createUsersService(options) {
  const {
    usersRepository,
    otpRepository,
    mailer,
    signUserSessionToken,
    userSessionTtlSeconds,
    generateOTP = defaultGenerateOTP,
    now = () => Date.now()
  } = options;

  return {
    listUsers() {
      return usersRepository.listUsers().map(toPublicUser);
    },

    async createUser({ name, email, password, role = 'editor' }) {
      if (usersRepository.emailExists(email)) {
        throw conflict('Email already exists');
      }

      const passwordHash = await hashPassword(password);
      const user = usersRepository.createUser({ name, email, passwordHash, role });
      return toPublicUser(user);
    },

    deleteUser(id) {
      const deleted = usersRepository.deleteUser(id);
      if (!deleted) {
        throw notFound();
      }
    },

    async login(email, password) {
      const user = usersRepository.findByEmail(email);
      if (!user || !user.is_active) {
        throw unauthorized();
      }

      const passwordMatches = await verifyPassword(password, user.password_hash);
      if (!passwordMatches) {
        throw unauthorized();
      }

      const otp = generateOTP();
      otpRepository.save(otpKey(email), {
        codeHash: hashCode(otp),
        expiresAt: now() + OTP_EXPIRES_MS,
        attempts: 0,
        createdAt: now()
      });

      try {
        await mailer.sendOTP(email, otp);
      } catch {
        otpRepository.delete(otpKey(email));
        const error = new Error('Failed to send email');
        error.statusCode = 500;
        error.publicMessage = 'Failed to send email';
        throw error;
      }
    },

    verifyOtp(email, code) {
      const user = usersRepository.findByEmail(email);
      if (!user || !user.is_active) {
        throw badRequest('No OTP requested');
      }

      const record = otpRepository.findByEmail(otpKey(email));
      if (!record) {
        throw badRequest('No OTP requested');
      }

      if (record.expiresAt < now()) {
        otpRepository.delete(otpKey(email));
        throw badRequest('OTP expired');
      }

      if (record.attempts >= MAX_OTP_ATTEMPTS) {
        otpRepository.delete(otpKey(email));
        throw badRequest('Too many attempts');
      }

      if (hashCode(code) !== record.codeHash) {
        otpRepository.incrementAttempts(otpKey(email));
        throw badRequest('Invalid code');
      }

      otpRepository.delete(otpKey(email));

      const lastLoggedInAt = new Date(now()).toISOString();
      const updatedUser = usersRepository.updateLastLoggedInAt(user.id, lastLoggedInAt);

      const token = signUserSessionToken({
        userId: user.id,
        email: user.email,
        role: user.role
      });
      const expiresAt = now() + userSessionTtlSeconds * 1000;

      return {
        token,
        expiresAt,
        user: toPublicUser(updatedUser ?? user)
      };
    }
  };
}
