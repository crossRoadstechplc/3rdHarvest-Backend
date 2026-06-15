import crypto from 'crypto';
import { promisify } from 'util';

const scryptAsync = promisify(crypto.scrypt);
const SCRYPT_KEY_LENGTH = 64;

export async function hashPassword(plain) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derivedKey = await scryptAsync(plain, salt, SCRYPT_KEY_LENGTH);
  return `scrypt$${salt}$${derivedKey.toString('hex')}`;
}

export async function verifyPassword(plain, stored) {
  if (!stored || !stored.startsWith('scrypt$')) {
    return false;
  }

  const [, salt, hash] = stored.split('$');
  if (!salt || !hash) {
    return false;
  }

  const derivedKey = await scryptAsync(plain, salt, SCRYPT_KEY_LENGTH);
  const storedBuffer = Buffer.from(hash, 'hex');
  const derivedBuffer = Buffer.from(derivedKey);

  if (storedBuffer.length !== derivedBuffer.length) {
    return false;
  }

  return crypto.timingSafeEqual(storedBuffer, derivedBuffer);
}
