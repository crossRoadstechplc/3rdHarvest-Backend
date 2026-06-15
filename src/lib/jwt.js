import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

export function signSiteToken(payload, secret = env.JWT_SECRET) {
  return jwt.sign(payload, secret, { expiresIn: '2h' });
}

export function verifyToken(token, secret = env.JWT_SECRET) {
  return jwt.verify(token, secret);
}

export function signAdminToken(payload, ttlSeconds, secret = env.JWT_SECRET) {
  return jwt.sign(payload, secret, { expiresIn: ttlSeconds });
}

export function signNewsletterUnsubscribeToken(payload, ttlSeconds = 60 * 60 * 24 * 30, secret = env.JWT_SECRET) {
  return jwt.sign(payload, secret, { expiresIn: ttlSeconds });
}

export function signUserSessionToken(payload, ttlSeconds, secret = env.JWT_SECRET) {
  return jwt.sign({ ...payload, type: 'user_session' }, secret, { expiresIn: ttlSeconds });
}

// Backward-compatible alias.
export const signUserToken = signSiteToken;
