# ARCHITECTURE.md — CreatorHub

**Status:** Approved design (2026-12-20). It describes the target. `PROGRESS.md` says what is really built.

References: `CREATORHUB_PRD.md`, `TECH_STACK.md`, `API.md`.

## 1. Overview

```mermaid
flowchart LR
    B[Browser] -->|"pages and /api/*"| N["Next.js :3100"]
    N -->|"forwards /api/*"| E["Express :4100"]
    B <-->|"live events (Socket.IO)"| IO["Socket.IO :4100"]
    subgraph Node["One Node.js process"]
        E --> S[Services]
        IO --> S
    end
    S --> DB[(MongoDB)]
    S --> FS[["backend/storage (private files)"]]
```

- REST changes and reads data. Socket.IO only delivers news quickly. MongoDB is the source of truth.
- REST and sockets call the same services, so permission rules exist only once.

## 2. Folder structure

Folders appear when a phase needs them.

```
creatorhub/
├── backend/
│   ├── src/
│   │   ├── server.js             # starts HTTP, database, sockets
│   │   ├── app.js                # builds Express, used by tests too
│   │   ├── config/env.js
│   │   ├── lib/                  # errors, database, cursor
│   │   ├── middleware/           # checkOrigin, requireAuth, validate, rateLimits, upload, errorHandler
│   │   ├── models/               # Mongoose models
│   │   ├── schemas/              # zod schemas
│   │   ├── routes/  controllers/  services/
│   │   ├── policies/             # who may see and do what (§7)
│   │   ├── sockets/              # login check, message and presence events
│   │   ├── storage/              # storage adapter
│   │   └── jobs/                 # cleanup of unused media
│   ├── scripts/                  # start and stop MongoDB, setPassword, later makeAdmin and seedDemo
│   ├── storage/                  # uploads, ignored by Git
│   └── tests/
├── .mongodb/                     # local MongoDB: program and data, ignored by Git
├── frontend/
│   ├── next.config.mjs           # /api proxy, security headers
│   └── src/
│       ├── proxy.js              # sends visitors to the login (comfort only)
│       ├── app/
│       │   ├── page.jsx          # landing page
│       │   ├── (auth)/           # login, register
│       │   ├── (app)/            # everything with the navigation
│       │   │   └── (private)/    # pages that need a login
│       │   └── design/           # design system, development only
│       ├── components/           # ui, layout, landing, posts, communities, messages ...
│       └── lib/                  # api, socket, theme, contexts
└── project docs
```

## 3. Frontend

**Rendering**

| Pages | How | Why |
|---|---|---|
| Landing | Static | Same for everyone |
| Public profile, community, post | Server component, fetches from Express and passes on the cookie | Fast first view, link previews, search engines |
| Feeds, messages, notifications, settings | Client components | Personal, interactive, always changing |

Server-rendered pages with personal content are never cached. Otherwise one user could see another user's version.

**State:** local state and React context (current user, socket, unread counts). No global state library.

**Optimistic updates:** like, bookmark and follow change immediately and go back if the server refuses.

**Home feed:** the PRD has no route for it. Proposal: `/home`. `/` stays the landing page and sends logged-in users to `/home`.

## 4. Backend

Route → controller → service → Mongoose model. The order of middleware matters:

`helmet → no-store → checkOrigin → JSON parser → cookies → requireDatabase → rate limit → requireAuth → validate → controller → errorHandler`

- `checkOrigin` refuses changes that don't come from our frontend (CSRF protection).
- `requireDatabase` answers 503 at once when the database is gone, so nobody waits for a timeout.
- `validate` replaces the body with the checked values.
- Response and error formats: `API.md` §1.

## 5. Data model

```mermaid
erDiagram
    User ||--o{ Session : has
    User ||--o{ Follow : "follower / following"
    User ||--o{ Block : "blocker / blocked"
    User ||--o{ Community : owns
    User ||--o{ CommunityMember : "is"
    Community ||--o{ CommunityMember : has
    User ||--o{ Post : writes
    Community |o--o{ Post : contains
    Post ||--o{ Media : shows
    Post ||--o{ Comment : has
    Comment |o--o{ Comment : "reply to"
    Post ||--o{ Like : gets
    Post ||--o{ Bookmark : "saved as"
    User }o--o{ Conversation : "takes part"
    Conversation ||--o{ Message : contains
    User ||--o{ Notification : receives
    User ||--o{ Report : sends
    User ||--o{ ModerationAction : performs
```

### Collections, fields and indexes

Every collection has `_id`. `createdAt` / `updatedAt` are set by Mongoose in UTC. **U** = unique index.

| Collection | Main fields | Indexes |
|---|---|---|
| `users` | email, passwordHash, username, displayName, bio, website, avatarId, coverId, role (`user`, `admin`), status (`active`, `deactivated`, `suspended`, `deleted`), followerCount, followingCount | **U** email · **U** username · displayNameLower |
| `sessions` ⁺ | tokenHash, userId, expiresAt, userAgent (P1: lastUsedAt) | **U** tokenHash · userId · expiresAt (TTL: MongoDB deletes expired ones) |
| `follows` | followerId, followingId | **U** (followerId, followingId) · (followerId, _id) · (followingId, _id) |
| `blocks` | blockerId, blockedId | **U** (blockerId, blockedId) · (blockerId, _id) · blockedId |
| `communities` | name, slug, description, category, hue, visibility (`public`, `private`), rules[≤15], ownerId, avatarId, coverId, memberCount, postCount, status (`active`, `archived`) | **U** slug · ownerId · (status, memberCount, _id) · (status, _id) |
| `communityMembers` | communityId, userId, role (`member`, `moderator`, `owner`), status (`pending`, `active`, `banned`), later mutedUntil | **U** (communityId, userId) · (userId, status, _id) · (communityId, status, _id) |
| `posts` | authorId, communityId?, type (`text`, `image`, `video`), text, tags[≤5], media[≤4] { _id, kind, altText, width, height }, visibility (`public`, `community`), status (`published`, `removed`, `deleted`), editedAt, likeCount, commentCount, hotScore | (communityId, status, _id) · (authorId, status, _id) · (visibility, status, _id) · the same three with hotScore · (status, hotScore, _id) · (searchWords, _id) |
| `media` ⁺ | ownerId, kind (`image`, `video`), mimeType, sizeBytes, storageKey, purpose (`avatar`, `cover`, `post`), communityId?, postId?, status (`temporary`, `attached`, `deleting`) | **U** storageKey · ownerId · postId · (status, updatedAt) |
| `comments` | postId, authorId, parentId?, text, replyCount, status (`published`, `removed`, `deleted`), editedAt | (postId, parentId, _id) · authorId |
| `likes` | userId, postId | **U** (userId, postId) · postId |
| `bookmarks` | userId, postId | **U** (userId, postId) · (userId, _id) · postId |
| `conversations` | type (`direct`, later `group`), directKey, participants[≤30] { userId, lastReadMessageId, unreadCount }, lastMessageId, later name and role | **U** directKey · (participants.userId, lastMessageId) |
| `messages` | conversationId, senderId, clientMessageId, text | **U** (conversationId, senderId, clientMessageId) · (conversationId, _id) |
| `notifications` | recipientId, actorId, type, targetType, targetId, dedupeKey, readAt | **U** (recipientId, dedupeKey) · (recipientId, _id) · (recipientId, readAt) |
| `reports` | reporterId, targetType, targetId, communityId?, reason, details, snapshot?, status (`open`, `resolved`, `dismissed`), handledBy | **U** (reporterId, targetType, targetId) while open · (communityId, status, _id) · (status, _id) |
| `moderationActions` | actorId, communityId?, action, targetType, targetId, reason, reportId? | (communityId, _id) · (targetType, targetId) |

⁺ Added to the PRD list. `sessions` makes logout real. `media` lets us find and delete files that were uploaded but never used.

### Reference or embed?

- **Own collection** when the list can grow without limit or is queried alone: members, likes, follows, comments, messages. A MongoDB document can't be larger than 16 MB, and rewriting a huge array for each like is slow.
- **Embedded** when it is small, limited and always read together: community rules, tags, participants of a conversation (at most 30).

### Consistency

- A like is a new `likes` record plus `likeCount + 1` on the post, **in one transaction**. The unique index makes a double click harmless.
- The database is the judge: we insert and handle error 11000 (duplicate key) instead of checking first. Two requests at the same time would both pass a check.
- **Follow and block at the same moment:** both transactions change both user records. MongoDB lets only one of them win and runs the other again, so a follow can never survive a block.
- **Joining while the owner changes the community:** joining always writes to the community, too. So if it becomes private, public or archived at the same moment, MongoDB notices the conflict, and nobody ends up with a wrong membership.
- **Writing while a community becomes private:** a new post always writes to its community, too (`postCount`). So MongoDB notices if the owner changes the community at the same moment, and a post for members can never become public by accident.
- There is no number of posts on profiles. It would also count posts in private communities and tell others that they exist.
- `directKey` is the two user IDs sorted and joined. It prevents two chats between the same two people.

### Deleting

| What | What happens |
|---|---|
| Post | Text, tags and files are removed, status `deleted`. Only an empty record stays for its comments and reports. Likes and bookmarks are deleted in the same transaction. The link shows "This post isn't available", the same as for a private post |
| Comment with replies | Its text is removed and it shows "This comment is no longer there", so the replies keep their place. It disappears with its last reply |
| Comment without replies | Deleted |
| Removed by a moderator | Status `removed`. Hidden, but can be restored |
| Community | Archived: read-only and hidden from discovery. The owner can delete it for good after typing its name, with all its posts and files |
| Account | Owner of a community must hand it over or archive it first. Posts and media are deleted, profile data is erased, messages stay in the other person's chat as "Deleted user" |

## 6. Login and sessions

1. Login checks the password with bcrypt. Unknown email and wrong password give the same answer.
2. The server creates 32 random bytes. The browser gets them in a cookie; the database stores only the SHA-256 hash. A leaked database therefore contains no usable sessions.
3. Cookie: `HttpOnly`, `SameSite=Lax`, `Secure` in production, 14 days.
4. Logout deletes the session and disconnects its sockets. A password change deletes all other sessions. A suspended account is refused with every request, because the status is checked each time.
5. Two limits protect the login: 50 requests in 15 minutes per IP address, and 10 wrong passwords per email. The second one matters more, because an attacker can change the address. Its downside: someone can lock another person's login for 15 minutes by guessing on purpose.

**In the frontend:**
- `proxy.js` sends visitors without a cookie to `/login?next=...`, and people with a cookie from `/` to `/home`.
- Layouts ask Express who is logged in while the page is created on the server. So there is no flicker and no "loading user" state in the browser.
- Pages in `app/(app)/(private)` need a login. Other pages in `(app)` are also for visitors.
- After login and logout the page is loaded completely new, so no data of another account stays in memory.
- `next` may only be a page of our own app. Otherwise a link to our login could send people to a fake website afterwards ("open redirect").

The cookie is named `creatorhub_session`. Cookies on `localhost` are shared between ports, so a general name could collide with `knowbase-ai`.

## 7. Who may see and do what

Lives in `policies/`. Everything else asks these functions.

### Seeing a post

All must be true:
1. Status is `published`, and the author is not suspended, deactivated or deleted.
2. No block between viewer and author, in either direction. Exception: moderators see all posts in their community. Otherwise people could hide from them by blocking them.
3. It has no community, or the community is public, or the viewer is an active member.
4. The viewer is not banned from the community.

Authors always see their own posts, also after leaving a private community. So they can still delete them. They can't read the comments there any more, because those are by the members and for the members (`canReadComments`).

### Liking and commenting

Everyone who sees a public post can like and comment, without joining. In a private community only members can. Not in an archived community, and never between people who blocked each other: moderators see posts of people who blocked them, but can't answer them. Taking back a like and deleting an own comment is always possible. See `canInteract` and `findPostToAnswer`.

There is one level of replies. An answer to a reply starts with `@name`. A deeper tree is hard to read, above all on phones.

The rule exists only once, as a database filter (`visiblePostsFilter` in `policies/posts.js`). Lists, single posts and the files of posts all use it, through `services/postVisibility.service.js`. Two versions, one for lists and one for single posts, could drift apart. The status of the author is checked when the authors are loaded, so a page can have fewer posts than asked for.

`posts.visibility` is copied from the community for a fast index. Changing a community from public to private updates its posts in the same operation.

### Role matrix

| Action | Visitor | User | Member | Moderator | Owner | Platform admin |
|---|:-:|:-:|:-:|:-:|:-:|:-:|
| See public community and posts | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| See private community posts | | | ✓ | ✓ | ✓ | reported items |
| Like, comment in public community | | ✓ | ✓ | ✓ | ✓ | ✓ |
| Publish in community | | | ✓ | ✓ | ✓ | |
| Approve members, remove/restore content, ban or mute members | | | | ✓ | ✓ | |
| Ban or remove a moderator | | | | | ✓ | |
| Edit settings and rules, manage moderators | | | | | ✓ | |
| Archive or delete community | | | | | ✓ | archive |
| Suspend account, remove any content | | | | | | ✓ |

A private community is visible by name, description, rules, pictures and member count, so people can ask to join. Its posts, members and the media of its posts are not. That someone is a member is visible only to other members.

See `policies/communities.js`. Moderators see all members, also people they have blocked, because they are responsible for everyone.

### Blocking

Works in both directions: no follow (existing ones are removed), no messages, no comments or likes on each other's posts, and hidden in feeds, search and lists. A blocked person sees "This profile isn't available", exactly like for an unknown name. The person who blocked sees only the name and "Unblock". They can always find out by logging out, because public profiles stay public.
In a shared community or group chat, both stay. Their messages are collapsed for each other.

## 8. Feeds and ranking

| Feed | Contains | Sorting |
|---|---|---|
| Home | Own posts + followed people + joined communities | Latest (default) or popular |
| Following | Followed people | Latest (default) or popular |
| Community | One community | Latest or popular |
| Explore | All public posts, except in archived communities | Popular (default) or latest |

Feeds are built when they are read ("fan-out on read"): one query with `$in`. Copying every post into every follower's feed is only worth it at a much bigger scale.

**Popular score**, saved on the post and updated with each like or comment:

`hotScore = log10(max(1, likes + 2 × comments)) + createdAtSeconds / 45000`

In words: ten times more engagement is worth the same as being 12.5 hours newer. Comments count double because they take more effort. New posts slowly overtake old ones without any background job, because only the creation time is used, never "now". The counts and the score change in one step (`lib/hotScore.js`), so they always fit together.

**Speed**, measured with 50,000 posts: every feed needs less than 10 ms, also for someone who follows 1,500 people and is in 150 communities. Before the index (status, hotScore, _id) existed, "popular" needed 362 ms for that person, because MongoDB collected all 50,000 posts and sorted them. A test with 3,000 posts watches this. It could get slow for someone who follows many people who all stopped posting long ago: then MongoDB walks through many newer posts of others.

**Trending (P1):** see §9.

**Cursor pagination:** the cursor holds the sort value and `_id` of the last item, and the next page asks for items after it. With page numbers, a new post would push an item onto the next page and it would show twice. With "popular" a score can change between two pages, so the frontend also drops IDs it already has.

## 9. Search

Users, communities and posts have a field `searchWords`: their text as simple lowercase words without accents ("Café CAMERAS!" → `cafe`, `cameras`). Every word of a search must match the beginning of a saved word, so "cam" finds "cameras". Results use the filters from §7, and the words are never sent to the browser.

**Why not MongoDB's text index?** Measured with 50,000 posts: for a common word the text index needed 90 to 107 ms, because it reads every match before sorting. The word list needed 1 to 4 ms. The price: about 2.5 times more data for each post.

Sorting: people by followers, communities by members, posts by popular or latest. Posts in archived communities are left out.

Limits: no typo tolerance, and signs are ignored ("c++" searches for "c"). At most 500 different words of a post are saved. A separate search service is justified only when users really need more.

**Trending** shows the 20 posts with the most new likes and comments (comments count double), or the 20 communities with the most new members, in 24 hours or 7 days. Only public content. It is calculated for every request: 159 ms with 200,000 likes in a week. With more traffic it should be cached for a minute.

Recent searches are saved only in the browser and are cleared when logging out.

## 10. Real-time messaging

**Connecting:** the browser connects to `:4100` with the session cookie. Browsers don't apply CORS to WebSockets, so the server checks the `Origin` itself. Then it looks up the session and sets `socket.data.user`. The connection ends with a logout and when the session expires.

**Rooms:** `user:<id>` (all tabs of a person), `session:<id>` (to disconnect after logout), `conversation:<id>` (only after a membership check).

```mermaid
sequenceDiagram
    participant A as Browser A
    participant S as Server
    participant D as MongoDB
    participant B as Browser B
    A->>S: send_message (conversationId, clientMessageId, text)
    S->>S: logged in? member? blocked? valid? too fast?
    S->>D: save message
    D-->>S: saved
    S-->>A: ok + saved message
    S->>B: receive_message
    B->>S: message_seen
    S-->>A: message_seen
```

- **Saved before confirmed.** A message shows as sent only after MongoDB has it.
- **No duplicates.** The browser creates `clientMessageId` (a UUID). If the answer gets lost and it sends again, the unique index finds the first one and returns it.
- **Order** is by `_id`. Saving a message first updates the conversation in the same transaction. So two messages at the same time wait for each other, and their IDs are always in the right order.
- **Login:** every event checks the session again. An idle connection is checked once a minute, so a new password or a suspended account also ends it.
- **REST as a second way:** if the socket is not connected or doesn't answer, the browser sends the message with `POST /conversations/:id/messages`. Both use the same service.
- **After a lost connection** the browser asks `GET /conversations/:id/messages?after=<last id>`, fills the gap and sends messages again that failed.
- **Presence** is counted in memory per open connection. A person is offline when the last tab has been closed for 10 seconds, so a reload doesn't flicker. Only people who share a conversation see it, and it resets with a server restart.
- **Typing** is never saved and disappears by itself after 5 seconds.
- **Leaving or being removed** takes the person's sockets out of the room immediately.

**Who may write to whom:** any active user, unless one blocked the other. New chats are rate limited. Message requests for strangers are a possible P1.

**Privacy:** nobody can read other people's chats, including admins. A report stores a copy of only the reported message, and only platform admins see it. Messages are not end-to-end encrypted, and the UI must not claim it.

## 11. Media

1. The browser uploads the file (`POST /media`) and sees progress.
2. Multer writes it to `storage/temp` with a hard size limit. The server reads the first bytes to find the real type; name and MIME type can be faked.
3. It moves to `storage/media/<random uuid>` and gets a `media` record with status `temporary`.
4. Publishing attaches it: the server checks that it belongs to the user and is unused, then saves post and media in one transaction. So a failed upload can never create a broken post. That is why the PRD's states "publishing" and "failed" exist only in the browser: the server only knows complete posts.
5. Avatars and covers work the same way. A replaced picture is deleted after the transaction, because files can't be part of one. It gets the status `deleting` first, so if removing the file fails, the cleanup tries again.
6. The browser makes pictures smaller before the upload (posts: at most 2048 px). That also removes hidden data such as the place where a photo was taken. The server can't enforce this without an image library, so someone who uses the API directly can still upload their own original. Videos are uploaded as they are, and the form says so.
7. A cleanup job (`jobs/mediaCleanup.js`) runs at the start and every hour. It deletes `temporary` files older than 24 hours. It changes the status before it removes the file, so it can't delete a file that is being published at that moment.

Files are only available through `GET /media/:id`, which applies the rule of the post it belongs to. Express's `sendFile` supports ranges, so videos can be seeked. Responses use `nosniff`; media of private communities is never cached by shared caches.

## 12. Decisions

These answer the open questions in PRD §17.

| # | Question | Decision | Why | Trade-off |
|---|---|---|---|---|
| 1 | Sessions or tokens | Sessions in MongoDB, HTTP-only cookie | Real logout and suspension. JavaScript can't read the cookie, unlike a JWT in `localStorage` | One extra lookup per request; needs CSRF protection |
| 2 | Rendering | Server for public pages, client for personal ones | Previews and speed where they matter | Two ways of loading data |
| 3 | Reference or embed | §5 | No unlimited arrays | More queries, solved with `$in` |
| 4 | Search | Own list of words with an index (§9) | Nothing to install, faster than the text index | No typo tolerance, more data |
| 5 | Media storage | Local disk behind an adapter | Free, private | One server only |
| 6 | Video | MP4/WebM, 60 MB | Plays in browsers without converting | No codec check without ffmpeg |
| 7 | Private messages | Admins see only a reported message | Privacy | Less context for a decision |
| 8 | Ranking | §8 | Explainable, indexable, no job | Not personal |
| 9 | Notifications | P0: follow, like, comment, reply, join request, approved/rejected, new message (one per conversation). P1: mention, group, live delivery, preferences | Core loop first | |
| 10 | Deployment | Local demo first, see `TECH_STACK.md` §9 | Free and reliable | No public link at first |
| 11 | `/api` through Next.js | Yes, except sockets | Same origin, simple cookies, no CORS | One more hop |
| 12 | Transactions | Replica set with one member | Correct counters | Slightly more setup |
| 13 | Password recovery | Not in the MVP: it needs an email service. A local script sets a new password | Free-first | Not usable for a public launch |

## 13. Gaps found in the PRD

| Gap | Proposal |
|---|---|
| No route for the home feed | `/home` |
| No routes for login and register | `/login`, `/register` |
| No place for community moderators (only `/admin/reports`) | `/communities/:slug/moderation` |
| No route for community settings or creating one | `/communities/new`, `/communities/:slug/settings` |
| Landing page (P0) is in no phase | Basic version in Phase 1, real screenshots in Phase 12 |
| Account deletion is P0 in §6.2 and P1 in Phase 10 | Build it in Phase 10 as P0 |
| Notifications come after the features that create them | Features call one `notify()` function, added in Phase 9 |
| Avatars (Phase 3) need uploads (Phase 5) | Build the storage adapter in Phase 3 with images, extend it in Phase 5 |
| No routes for follower lists | `/u/:username/followers`, `/u/:username/following` |

## 14. Logging and errors

`console` with short context: route, IDs, error code. Never content, passwords, cookies or tokens. Unknown errors become a general 500 message; details stay on the server.

## 15. Maintenance

Update this file with every approved change.
