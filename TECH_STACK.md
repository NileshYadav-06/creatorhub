# TECH_STACK.md — CreatorHub

**Status:** Approved by the owner on 2026-12-20.

Versions are the latest stable releases on that date and are pinned when installed.

## 1. Frontend

| Technology | Version | Why |
|---|---|---|
| Next.js (App Router) | 16.5.2 (see §8) | Routing, server rendering for public pages, `/api` proxy to Express |
| React | 19.3.x | UI |
| JavaScript (JSX) | — | No TypeScript (PRD §10) |
| Tailwind CSS + `@tailwindcss/turbopack` | 4.3.x | Styling. Tokens are defined once with `@theme` in `globals.css` |
| `socket.io-client` | 4.8.x | Live messaging (Phase 8) |

No state library, no data-fetching library, no component kit, no icon package. `fetch`, React context and a few own components are enough. Add one only when a real problem appears.

## 2. Backend

| Package | Version | Why | Phase |
|---|---|---|---|
| Node.js | 26.x (min. 22.18) | Runtime | 1 |
| `express` | 5.x | REST API. Version 5 handles errors of async routes | 1 |
| `helmet` | 9.x | Secure HTTP headers | 1 |
| `mongoose` | 9.x | Schemas, validation and queries for MongoDB | 2 |
| `zod` | 4.x | Validates requests and socket events | 2 |
| `bcryptjs` | 3.x | Password hashing without a native build on Windows | 2 |
| `cookie-parser` | 1.4.x | Reads the session cookie | 2 |
| `express-rate-limit` | 8.x | Limits for login, posts, messages, reports | 2 |
| `socket.io` | 4.8.x | Live events | 2 (login check), 8 (messages) |
| `multer` | 2.x | Receives uploads, which Express can't do alone | 3 |
| `supertest` (dev) | 7.x | API tests | 1 |

Possible later, only with approval: `sharp` (image resizing, P1) and ffmpeg (video thumbnails, P1).

## 3. Database

MongoDB Community Server, running locally as a **replica set with one member**. MongoDB only supports transactions on a replica set, and we need them to keep counters and records in step (for example a like and `likeCount`).

Tests use the same server with a separate database, `creatorhub_test`.

Installed: version 9.0.9, from MongoDB's official ZIP file, in `.mongodb/` (ignored by Git). `npm run dev` and `npm test` in `backend/` start it when needed. It accepts connections only from this computer, because the local database has no password. A hosted database must have one.

## 4. Authentication

Email + password, hashed with bcrypt. Server-side sessions in MongoDB with an HTTP-only cookie. See decision 1 in `ARCHITECTURE.md` §12.

## 5. Real-time

Socket.IO in the same Node.js process as Express. The browser connects directly to the API port, because the Next.js proxy is meant for normal requests.

## 6. Media

Local folder `backend/storage`, behind a small adapter (`save`, `read`, `remove`) so another storage can replace it later.

| Type | Formats | Limit (changeable in `.env`) |
|---|---|---|
| Image | JPEG, PNG, WebP | 8 MB each, 4 per post (`MAX_POST_IMAGE_MB`) |
| Video | MP4, WebM | 60 MB, 1 per post (`MAX_VIDEO_MB`, also `proxyClientMaxBodySize` in `next.config.mjs` and `MAX_VIDEO_MB` in `frontend/src/lib/media.js`) |
| Avatar, cover | JPEG, PNG, WebP | 4 MB |

SVG is refused because it can contain scripts. Without ffmpeg the server can check the container of a video but not its codec, so an unusual MP4 may upload and still not play. To reduce that, the form first checks that the browser of the author can play the video. H.264 MP4 works everywhere. QuickTime (`.mov`) is refused, because not every browser plays it.

## 7. Testing

Node's built-in test runner, `supertest` for the API, `socket.io-client` for socket tests. The UI is checked in a real browser. An automated browser test tool is decided in Phase 11.

## 8. Environment

Windows 11, PowerShell. Each app has an `.env.example`; real `.env` files are never committed.

**Smart App Control** is active on this computer. It blocks program files that Windows doesn't know yet, also inside npm packages. On 2026-12-20 it blocked Next.js 16.5.3 and allowed 16.5.2. So after updating a package with native files (Next.js, Tailwind), run `npm run build` at once. If it is blocked, go back to the last version that worked. Don't turn the protection off.

| | Port |
|---|---|
| Frontend | 3100 |
| Backend | 4100 |
| MongoDB | 27017 |

## 9. Deployment

The goal is a local demo that always works. A public version is possible later: one Node.js host, one Next.js host and a hosted MongoDB. Its limits:
- Many free hosts delete local files on restart, so uploads need an object storage adapter first.
- Free hosts may sleep, which disconnects live chat.
- Presence lives in memory, so only one API instance can run without Redis.
- Check the current terms and quotas of a host before relying on them.
