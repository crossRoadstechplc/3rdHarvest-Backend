# 3rd Harvest Backend

Modular Express + SQLite backend for OTP auth, admin CMS, newsletter, leads, and Insights publishing.

## Install

```bash
npm install
```

## Run Server

```bash
npm run dev
```

## Run Tests

```bash
npm test
```

Watch mode:

```bash
npm run test:watch
```

## Environment

Copy `.env.example` to `.env` and configure:

- `PORT`
- `NODE_ENV`
- `APP_ORIGIN`
- `TRUST_PROXY` (`1` behind one reverse proxy like Nginx, `false` for local)
- `JWT_SECRET`
- `ADMIN_PASSWORD`
- `ADMIN_TOKEN_TTL_SECONDS`
- `DATABASE_PATH`
- `PUBLIC_API_BASE_URL`
- `PUBLIC_SITE_BASE_URL`
- `PUBLIC_POST_BASE_URL` (public frontend post URL base, e.g. `https://3rdharvest.org/insights`)
- `UPLOADS_DIR`
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `FROM_EMAIL`

## Block-Based Post Model

Admin post create/update supports block source content.

Backend stores:

- `content_blocks_json` (source of truth)
- `content_html` (backend-rendered + sanitized)
- `content_text` (plain text for search/preview)

Compatibility:

- Legacy `content_html` input still works.
- New standard is `content_blocks_json`.

Supported block types:

- `heading`
- `paragraph`
- `image`
- `video`
- `quote`
- `divider`
- `linkCard`

## Uploads

Admin-protected upload endpoints:

- `POST /api/admin/uploads/image`
- `POST /api/admin/uploads/video`

Request type:

- `multipart/form-data`
- file field: `file`
- optional field: `postId`

Limits:

- image max: `1 MB` (`image/jpeg`, `image/png`, `image/webp`)
- video max: `3 MB` (`video/mp4`, `video/webm`)

Notes:

- Frontend can compress images before upload.
- Backend still enforces max size and mime rules.

Storage:

- `UPLOADS_DIR/posts/{postId}/...` when `postId` is supplied
- `UPLOADS_DIR/posts/unassigned/...` otherwise

Static serving:

- `/uploads/*` is served directly by Express.
- Upload responses return URLs aligned with `/uploads/...`.

## Newsletter Post Notifications

When a post becomes `published`, the backend emails current newsletter subscribers a link to the public post page.
The link base is controlled by `PUBLIC_POST_BASE_URL` (not `/api/posts`).

- Triggered on:
- create with `status=published`
- update transition from non-published -> `published`
- Not sent to unsubscribed users.
- Deduplicated per post/email (same subscriber is notified once per post).

## Endpoint Examples

### Upload image

`POST /api/admin/uploads/image`

Form-data:

- `file`: binary image
- `postId` (optional): integer

### Upload video

`POST /api/admin/uploads/video`

Form-data:

- `file`: binary video
- `postId` (optional): integer

### Create post (admin)

`POST /api/admin/posts`

```json
{
  "title": "Coffee Systems Update",
  "slug": "coffee-systems-update",
  "content_type": "update",
  "excerpt": "Short summary",
  "content_blocks_json": [
    { "id": "b1", "type": "heading", "order": 1, "data": { "text": "Title", "level": 2 } },
    { "id": "b2", "type": "paragraph", "order": 2, "data": { "html": "<p>Body</p>" } }
  ],
  "status": "published",
  "category_id": 1,
  "author_id": 1,
  "tag_ids": [1, 2]
}
```

### Update post (admin)

`PUT /api/admin/posts/:id`

Same body shape as create.

### Get admin post

`GET /api/admin/posts/:id`

Returns full CMS shape including:

- `content_blocks_json`
- `content_html`
- `content_text`
- metadata, `category`, `author`, `tags`

### Get public post

`GET /api/posts/:slug`

Returns published post with:

- `content_html`
- `content_text`
- `content_blocks_json`
- `content_type`, links, metadata, `category`, `author`, `tags`

## DB Initialization

Schema/migrations run automatically at startup via `src/db/migrations.js`.
