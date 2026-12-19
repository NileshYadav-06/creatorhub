# API.md — CreatorHub

**Status:** Contract for all phases. The column **Phase** shows when an endpoint is built; `PROGRESS.md` shows what exists. Update this file together with the code.

Base path: `/api/v1`. The browser calls it through Next.js (`http://localhost:3100/api/v1`).

## 1. Conventions

**Login:** cookie `creatorhub_session`. Column **Access**: `public`, `user` (logged in), or a role.

**Changes** (`POST`, `PATCH`, `PUT`, `DELETE`) need an `Origin` header of our frontend. Browsers add it. In Postman, set `Origin: http://localhost:3100`.

**One item** → the object. **List** →

```json
{ "items": [], "nextCursor": "6b26ffed581aef4baf5de62d" }
```

Send `nextCursor` back as it is. Its form depends on the sorting (`6b26...` or `12_6b26...`), so start again without it when the sorting changes. It is `null` on the last page. A page can have fewer items than `limit`, because hidden people are left out. Query: `?cursor=...&limit=20` (max. 50).

**Error**

```json
{ "error": { "code": "VALIDATION_ERROR", "message": "Check the marked fields.", "fields": { "username": "This username is taken" } } }
```

| Status | Meaning |
|---|---|
| 400 | `VALIDATION_ERROR`, `INVALID_JSON` |
| 401 | `NOT_LOGGED_IN`, `WRONG_LOGIN` |
| 403 | `FORBIDDEN` (may see it, but not do this), `FORBIDDEN_ORIGIN`, `ACCOUNT_SUSPENDED` |
| 404 | `NOT_FOUND`, also for things the user may not know about |
| 409 | `CONFLICT` (username, email or slug taken, wrong state) |
| 413 / 415 | `FILE_TOO_LARGE`, `REQUEST_TOO_LARGE` / `UNSUPPORTED_FILE` |
| 429 | `TOO_MANY_REQUESTS` |
| 500 | `INTERNAL_ERROR` |
| 503 | `SERVICE_UNAVAILABLE` (database not available) |

**Idempotent actions:** like, bookmark, follow, block and join use `PUT` (on) and `DELETE` (off). Calling them twice has the same result as once.

## 2. Endpoints

### System

| Method | Path | Access | Phase | Purpose |
|---|---|---|---|---|
| GET | `/health` | public | 1 | `{ status, database, uptimeSeconds }`. 503 when the database is not available |

### Auth

Limits in 15 minutes: 50 requests per IP address for register and login together, 10 wrong passwords per email.

| Method | Path | Access | Phase | Body → result |
|---|---|---|---|---|
| POST | `/auth/register` | public | 2 | `email, password, username, displayName` → 201 user |
| POST | `/auth/login` | public | 2 | `email, password` → user |
| POST | `/auth/logout` | public | 2 | → 204, also without a valid session |
| GET | `/auth/me` | user | 2 | → user with email and role |

Rules: password 10–72 bytes (bcrypt ignores the rest). Username 3–20 characters: `a-z 0-9 _`, unique, not reserved.

### Users

| Method | Path | Access | Phase | Purpose |
|---|---|---|---|---|
| GET | `/users/:username` | public | 3 | Profile with counts, `isOwn`, `isFollowing`, `isBlocked`. For someone you blocked: only the names. For someone who blocked you: 404 |
| PATCH | `/users/me` | user | 3 | `displayName, bio, website, avatarId, coverId`. All optional, `null` removes a picture |
| PUT / DELETE | `/users/:username/follow` | user | 3 | Follow / unfollow → `{ isFollowing, followerCount }` |
| GET | `/users/:username/followers` | public | 3 | List |
| GET | `/users/:username/following` | public | 3 | List |
| PUT / DELETE | `/users/:username/block` | user | 3 | Block / unblock → 204 |
| GET | `/users/me/blocks` | user | 3 | List |
| GET | `/users/:username/posts` | public | 5 | List, newest first, only posts the viewer may see |
| GET | `/users/:username/communities` | public | 4 | List, last joined first. Others see only public ones that are not archived |

### Communities

| Method | Path | Access | Phase | Purpose |
|---|---|---|---|---|
| GET | `/communities` | public | 4 | List: `?q=&category=&sort=members\|newest`. `q` finds starts of words in name and description |
| POST | `/communities` | user | 4 | `name, slug, description, category, hue, visibility, rules?` → 201. 10 in 15 minutes |
| GET | `/communities/:slug` | public | 4 | Details, own `membership`, `canSeeInside`. For moderators also `openRequestCount` |
| PATCH | `/communities/:slug` | owner | 4 | All fields of `POST` except `slug`, and `avatarId, coverId`. All optional. From private to public: open requests are accepted |
| POST | `/communities/:slug/archive` | owner | 4 | Archive, `DELETE` to reopen |
| DELETE | `/communities/:slug` | owner | 4 | `confirmName` |
| PUT | `/communities/:slug/membership` | user | 4 | Join (public) or request (private) → `{ membership, memberCount }` |
| DELETE | `/communities/:slug/membership` | member | 4 | Leave or withdraw the request. Not for the owner |
| GET | `/communities/:slug/members` | public, private: member | 4 | List with `role`. `?role=staff`: only owner and moderators |
| GET | `/communities/:slug/requests` | moderator | 4 | Open requests |
| POST | `/communities/:slug/requests/:username` | moderator | 4 | `decision: approve\|reject` → 204 |
| PATCH | `/communities/:slug/members/:username` | owner | 4 | `role: member\|moderator` → 204 |
| GET | `/communities/:slug/posts` | public, private: member | 5 | List. `?sort=latest\|popular` |

### Media and posts

| Method | Path | Access | Phase | Purpose |
|---|---|---|---|---|
| POST | `/media` | user | 3 | Multipart: `file`, `purpose` (`avatar`, `cover`, `post`) → 201 `{ id, kind, mimeType, sizeBytes }`. 60 uploads in 15 minutes. Limits: `TECH_STACK.md` §6 |
| GET | `/media/:id` | like its post or profile | 3 | The file, supports ranges |
| DELETE | `/media/:id` | owner | 5 | Only while unused → 204 |
| POST | `/posts` | user, in a community: member | 5 | `text, communitySlug?, media: [{ id, altText, width, height }], tags` → 201. Text can be empty with media. 30 in 15 minutes |
| GET | `/posts/:id` | by visibility | 5 | Post with `likeCount, commentCount, isOwn, isLiked, isBookmarked, canInteract` |
| PATCH | `/posts/:id` | author | 5 | `text, tags, media: [{ id, altText }]`, all optional. In a community only while being a member |
| DELETE | `/posts/:id` | author | 5 | → 204. Always possible, also after leaving the community |

### Feeds and interactions

| Method | Path | Access | Phase | Purpose |
|---|---|---|---|---|
| GET | `/posts/feed/home` | user | 6 | `?sort=latest\|popular` |
| GET | `/posts/feed/following` | user | 6 | `?sort=latest\|popular` |
| GET | `/posts/feed/explore` | public | 6 | `?sort=popular\|latest` |
| PUT / DELETE | `/posts/:id/likes` | user | 6 | → `{ isLiked, likeCount }`. With bookmarks 300 in 15 minutes |
| GET | `/posts/:id/comments` | by visibility | 6 | First level, newest first. `?parentId=` for replies, oldest first. Deleted ones with replies have only `isGone: true` |
| POST | `/posts/:id/comments` | user | 6 | `text, parentId?` → 201. `parentId` must be of the first level. 60 in 15 minutes |
| PATCH / DELETE | `/comments/:id` | author | 6 | `text` → comment / 204 |
| GET | `/bookmarks` | user | 6 | Own list, last saved first |
| PUT / DELETE | `/bookmarks/:postId` | user | 6 | Save / remove → `{ isBookmarked }` |

### Search and trending

| Method | Path | Access | Phase | Purpose |
|---|---|---|---|---|
| GET | `/search` | public | 7 | `?q=&type=users\|communities\|posts`, q 2–80 characters. For posts also `sort=popular\|latest` |
| GET | `/search/suggestions` | public | 7 (P1) | `?q=` → `{ users, communities }`, up to 4 each |
| GET | `/trending` | public | 7 (P1) | `?type=posts\|communities&window=day\|week`. Up to 20, no further pages |

### Conversations

| Method | Path | Access | Phase | Purpose |
|---|---|---|---|---|
| GET | `/conversations` | user | 8 | List, newest message first: `otherUser, canSend, isOnline, unreadCount, otherLastReadId, lastMessage` |
| GET | `/conversations/unread-count` | user | 8 | `{ count }`: chats with unread messages |
| POST | `/conversations` | user | 8 | `username` → existing or new chat. Phase 9: `name, usernames` |
| GET | `/conversations/:id` | participant | 8 | Details |
| GET | `/conversations/:id/messages` | participant | 8 | `?before=` older ones, newest first. `?after=` missed ones, oldest first |
| POST | `/conversations/:id/messages` | participant | 8 | `clientMessageId, text`. Used when the socket is not available |
| PUT | `/conversations/:id/read` | participant | 8 | `messageId` |
| PATCH | `/conversations/:id` | group admin | 9 (P1) | `name, imageId` |
| POST / DELETE | `/conversations/:id/participants[/:userId]` | group admin, or self to leave | 9 (P1) | Add / remove |

### Notifications

| Method | Path | Access | Phase | Purpose |
|---|---|---|---|---|
| GET | `/notifications` | user | 9 | List |
| GET | `/notifications/unread-count` | user | 9 | `{ count }` |
| PUT | `/notifications/:id/read` | recipient | 9 | Mark one |
| PUT | `/notifications/read` | user | 9 | Mark all |

### Reports, moderation, settings

| Method | Path | Access | Phase | Purpose |
|---|---|---|---|---|
| POST | `/reports` | user | 10 | `targetType, targetId, reason, details?` |
| GET | `/reports` | admin, or moderator with `?community=slug` | 10 | Queue |
| PATCH | `/reports/:id` | same | 10 | `status: resolved\|dismissed` |
| POST | `/moderation/actions` | by role matrix | 10 | `action, targetType, targetId, communitySlug?, reason, reportId?` |
| GET | `/moderation/actions` | by role matrix | 10 | History |
| POST | `/settings/password` | user | 10 | `currentPassword, newPassword` |
| GET / DELETE | `/settings/sessions[/:id]` | user | 10 (P1) | Devices |
| GET / PATCH | `/settings/preferences` | user | 10 (P1) | Notifications, privacy |
| POST | `/settings/deactivate` | user | 10 | `password`. Logging in reactivates |
| DELETE | `/settings/account` | user | 10 | `password` |

Actions: `remove_content`, `restore_content`, `ban_member`, `unban_member`, `mute_member`, `unmute_member`, `warn_user`, `suspend_user`, `unsuspend_user`.

## 3. Socket events

Connect to `http://localhost:4100` with the session cookie (`withCredentials: true`). Without a valid session the connection is refused with the error `NOT_LOGGED_IN`. This part exists since Phase 2.

Browser → server. Each one answers with `{ ok: true, data }` or `{ ok: false, error: { code, message } }`.

| Event | Payload | Server checks |
|---|---|---|
| `join_conversation` | `conversationId` | Participant |
| `leave_conversation` | `conversationId` | — |
| `send_message` | `conversationId, clientMessageId, text` (1–4000 characters) | Participant, block, rate |
| `message_seen` | `conversationId, messageId` | Participant, message belongs to it |
| `typing_start` / `typing_stop` | `conversationId` | Participant, rate |

Server → browser.

| Event | Payload | Who gets it |
|---|---|---|
| `receive_message` | message | All tabs of both people |
| `message_seen` | `conversationId, userId, messageId` | The open conversation, and the other tabs of the reader |
| `typing_start` / `typing_stop` | `conversationId, userId` | The others |
| `user_online` / `user_offline` | `userId` | People who share a conversation |
| `notification` (Phase 9, P1) | notification | `user:<id>` |
