# 3rdHarvest Backend API

Express.js backend API for email OTP authentication with JWT session tokens.

## Features

- Email OTP authentication
- 2-hour JWT session tokens
- Rate limiting
- CORS support
- Secure OTP storage with hashing

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Copy environment variables:
   ```bash
   cp .env.example .env
   ```

3. Configure your `.env` file with:
   - SMTP credentials for email sending
   - JWT secret
   - App origin for CORS

4. Run the server:
   ```bash
   npm start
   ```

The server will start on port 3001 (or PORT from .env).

## API Endpoints

### POST /api/auth/request-code
Request an OTP code to be sent to an email.

**Body:**
```json
{
  "email": "user@example.com"
}
```

**Response:**
```json
{
  "ok": true
}
```

### POST /api/auth/verify-code
Verify the OTP code and get a session token.

**Body:**
```json
{
  "email": "user@example.com",
  "code": "123456"
}
```

**Response:**
```json
{
  "ok": true,
  "token": "jwt-token-here",
  "expiresAt": "2026-03-05T14:00:00.000Z"
}
```

### GET /api/auth/me
Get current user info from session token.

**Headers:**
```
Authorization: Bearer <token>
```

**Response:**
```json
{
  "ok": true,
  "email": "user@example.com",
  "exp": 1678022400
}
```