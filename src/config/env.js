import dotenv from 'dotenv';

dotenv.config();

function parseIntOr(value, fallback) {
  const parsed = Number.parseInt(value, 10);
  return Number.isNaN(parsed) ? fallback : parsed;
}

function parseTrustProxy(value) {
  if (value === undefined || value === null || value === '') {
    return false;
  }

  const normalized = String(value).trim().toLowerCase();
  if (normalized === 'true') {
    return true;
  }

  if (normalized === 'false') {
    return false;
  }

  const parsedInt = Number.parseInt(normalized, 10);
  if (!Number.isNaN(parsedInt)) {
    return parsedInt;
  }

  // Express supports subnet names/CSV (e.g. "loopback", "linklocal", "uniquelocal")
  return value;
}

function parseOrigins(value) {
  if (value === undefined || value === null || value === '') {
    return true;
  }

  if (value === '*') {
    return true;
  }

  const origins = String(value)
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  return origins.length > 0 ? origins : true;
}

export function loadEnv(overrides = {}) {
  const raw = { ...process.env, ...overrides };
  const port = parseIntOr(raw.PORT, 3001);
  const publicApiBaseUrl = raw.PUBLIC_API_BASE_URL ?? `http://localhost:${port}`;
  const publicSiteBaseUrl = raw.PUBLIC_SITE_BASE_URL ?? 'http://localhost:8080';

  return {
    NODE_ENV: raw.NODE_ENV ?? 'development',
    PORT: port,
    APP_ORIGIN: parseOrigins(raw.APP_ORIGIN),
    TRUST_PROXY: parseTrustProxy(raw.TRUST_PROXY),
    JWT_SECRET: raw.JWT_SECRET ?? 'change-me',
    SMTP_HOST: raw.SMTP_HOST ?? '',
    SMTP_PORT: parseIntOr(raw.SMTP_PORT, 587),
    SMTP_USER: raw.SMTP_USER ?? '',
    SMTP_PASS: raw.SMTP_PASS ?? '',
    FROM_EMAIL: raw.FROM_EMAIL ?? 'no-reply@example.com',
    ADMIN_PASSWORD: raw.ADMIN_PASSWORD ?? '',
    ADMIN_TOKEN_TTL_SECONDS: parseIntOr(raw.ADMIN_TOKEN_TTL_SECONDS, 7200),
    USER_SESSION_TTL_SECONDS: parseIntOr(raw.USER_SESSION_TTL_SECONDS, 14400),
    CONTACT_INBOX_EMAIL: raw.CONTACT_INBOX_EMAIL ?? 'info@3rdharvest.org',
    DATABASE_PATH: raw.DATABASE_PATH ?? raw.DB_PATH ?? './data/app.db',
    PUBLIC_API_BASE_URL: publicApiBaseUrl,
    PUBLIC_SITE_BASE_URL: publicSiteBaseUrl,
    PUBLIC_POST_BASE_URL:
      raw.PUBLIC_POST_BASE_URL ??
      raw.PUBLIC_INSIGHTS_BASE_URL ??
      `${publicSiteBaseUrl}/insights`,
    UPLOADS_DIR: raw.UPLOADS_DIR ?? './uploads'
  };
}

export const env = loadEnv();
