# Notepad

Self-hosted Excalidraw workspace — cloud-synced boards, login, folders, share/embed links, and a REST API for integrating into other apps.

Built to cover the main Excalidraw+ gaps without the per-seat subscription.

## Features

| Feature | Status |
|---------|--------|
| Full Excalidraw editor | ✅ |
| Login / register | ✅ (~10–50 users) |
| Unlimited boards + autosave | ✅ |
| Folders | ✅ |
| Share: edit / view / embed / embed-edit (guest) | ✅ |
| Realtime collab (Socket.IO) | ✅ |
| API keys + REST for integration | ✅ |
| Presentations / voice / AI | ❌ (later) |

## Quick start (local)

```bash
cp .env.example .env
npm install
npm run db:setup
npm run dev          # http://localhost:3000
npm run dev:collab   # collab on :3001 (separate terminal)
```

Default admin (from seed):

- email: `admin@local.dev`
- password: `admin123`

## Deploy (Railway)

Project is linked via Railway CLI. Redeploy:

```bash
railway up
```

Public URL is set in `NEXT_PUBLIC_APP_URL`. SQLite data lives on a Railway volume at `/app/data`.

## Integrate into another project

### 1. Guest edit inside another product (no Notepad login)

End users stay logged into *your* app only. Your backend holds an API key and
issues an `embed-edit` URL; the browser never sees Notepad credentials.

```bash
# Create board + guest-editable embed URL
curl -X POST "$APP/api/v1/scenes" \
  -H "Authorization: Bearer $API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Architecture from my app",
    "createShareLinks": ["embed-edit"]
  }'
```

Or for an existing board:

```bash
curl -X POST "$APP/api/v1/scenes/$SCENE_ID/guest-links" \
  -H "Authorization: Bearer $API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"mode":"embed-edit","expiresInSeconds":86400}'
```

Then iframe the returned URL:

```html
<iframe
  src="https://your-notepad.example/embed/<token>"
  style="width:100%;height:600px;border:0"
  allow="clipboard-read; clipboard-write"
></iframe>
```

| Mode | URL | Login? | Can edit? |
|------|-----|--------|-----------|
| `embed-edit` | `/embed/:token` | No | Yes |
| `embed` | `/embed/:token` | No | No (view) |
| `edit` | `/s/:token` | No | Yes (full page) |
| `view` | `/s/:token` | No | No |

Treat `embed-edit` tokens like secrets (anyone with the URL can edit). Prefer
short `expiresInSeconds` when possible.

Control who can iframe you with `EMBED_ALLOWED_ORIGINS` (CSP `frame-ancestors`).

### 2. REST API (API key)

Dashboard → **Create API key**. Use it as:

```http
Authorization: Bearer npk_<prefix>_<secret>
```

**List / get / delete**

- `GET /api/v1/scenes`
- `GET /api/v1/scenes/:id`
- `DELETE /api/v1/scenes/:id`
- `POST /api/v1/scenes/:id/guest-links`

**Session cookie auth** also works for browser calls to `/api/scenes/*`.

### 3. Typical integration flow

1. Your backend creates a scene via `POST /api/v1/scenes` with a service API key.
2. Store `scene.id` + the `embed-edit` URL in your DB (tied to your own user/doc).
3. Render that URL in an iframe — users edit without a Notepad account.

## Env

See `.env.example`. Important:

- `AUTH_SECRET` — change in production
- `NEXT_PUBLIC_APP_URL` — public base URL (used in share links)
- `NEXT_PUBLIC_COLLAB_URL` — Socket.IO server
- `EMBED_ALLOWED_ORIGINS` — comma-separated origins, or `*`

## Stack

Next.js 16 · Prisma + SQLite · `@excalidraw/excalidraw` · Socket.IO · JWT cookies + API keys
