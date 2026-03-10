import dotenv from 'dotenv';

dotenv.config();

function parseIntOr(value, fallback) {
  const parsed = Number.parseInt(value, 10);
  return Number.isNaN(parsed) ? fallback : parsed;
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

  return {
    NODE_ENV: raw.NODE_ENV ?? 'development',
    PORT: parseIntOr(raw.PORT, 3001),
    APP_ORIGIN: parseOrigins(raw.APP_ORIGIN),
    JWT_SECRET: raw.JWT_SECRET ?? 'change-me',
    SMTP_HOST: raw.SMTP_HOST ?? '',
    SMTP_PORT: parseIntOr(raw.SMTP_PORT, 587),
    SMTP_USER: raw.SMTP_USER ?? '',
    SMTP_PASS: raw.SMTP_PASS ?? '',
    FROM_EMAIL: raw.FROM_EMAIL ?? 'no-reply@example.com',
    ADMIN_PASSWORD: raw.ADMIN_PASSWORD ?? '',
    ADMIN_TOKEN_TTL_SECONDS: parseIntOr(raw.ADMIN_TOKEN_TTL_SECONDS, 7200),
    DATABASE_PATH: raw.DATABASE_PATH ?? raw.DB_PATH ?? './data/app.db',
    PUBLIC_API_BASE_URL: raw.PUBLIC_API_BASE_URL ?? `http://localhost:${parseIntOr(raw.PORT, 3001)}`,
    PUBLIC_POST_BASE_URL: raw.PUBLIC_POST_BASE_URL ?? `${raw.PUBLIC_API_BASE_URL ?? `http://localhost:${parseIntOr(raw.PORT, 3001)}`}/api/posts`,
    UPLOADS_DIR: raw.UPLOADS_DIR ?? './uploads'
  };
}

export const env = loadEnv();
