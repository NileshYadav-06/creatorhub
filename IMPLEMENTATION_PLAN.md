# IMPLEMENTATION_PLAN.md — CreatorHub

The phases are those of PRD §13. Each one is finished, tested and approved before the next begins. Tests are written inside each phase, not only in Phase 11.

```mermaid
flowchart LR
    P0[0 Planning] --> P1[1 Foundation] --> P2[2 Database + login] --> P3[3 Profiles]
    P3 --> P4[4 Communities] --> P5[5 Posts + media] --> P6[6 Feeds]
    P6 --> P7[7 Search] --> P8[8 Messaging] --> P9[9 Notifications + groups]
    P9 --> P10[10 Moderation] --> P11[11 Quality] --> P12[12 Demo]
```

**Priorities:** P0 first. P1 tasks are marked and are done at the end of their phase only if P0 is stable; otherwise they move to the list in §3.

## 1. Done means

- Acceptance criteria are met, and all tests pass.
- A test proves that another user and a logged-out visitor can't get in.
- Loading, empty, error and success states exist.
- Checked at 375, 768 and 1280 px, with the keyboard, in both themes.
- `PROGRESS.md` is updated, and `API.md` / `ARCHITECTURE.md` if something changed.

## 2. Phases

### Phase 0 — Planning
- T0.1 Review the PRD, list gaps and risks (`ARCHITECTURE.md` §13).
- T0.2 Answer the open questions (`ARCHITECTURE.md` §12).
- T0.3 Write the project docs.

**Accept:** decisions are explained and visible. The owner approves them.

### Phase 1 — Foundation and design system
- T1.1 Git, `.gitignore`, `.env.example` files, `launch.json`.
- T1.2 Express: `app.js`, `server.js`, `env.js`, error format, origin check, `GET /api/v1/health`, tests.
- T1.3 Next.js with Tailwind 4, `/api` proxy, security headers.
- T1.4 Design tokens, fonts, light and dark theme.
- T1.5 UI components and the `/design` page.
- T1.6 Navigation for desktop, tablet and phone, not-found and error page.
- T1.7 Basic landing page.

**Accept:** both apps run; health works through the proxy; no secrets in Git; tokens are in one place.

### Phase 2 — Database and login
Needs: approval of the decisions in `ARCHITECTURE.md` §12.
- T2.1 Install MongoDB as a replica set with one member; test a transaction from Node.js. Document start and stop.
- T2.2 `lib/database.js`, clean shutdown, database status in `/health`, separate test database.
- T2.3 `User` and `Session` models with indexes, reserved usernames.
- T2.4 Register, login, logout, me. `validate`, `requireAuth`, rate limits.
- T2.5 Login and register pages, auth context, `proxy.js`, user menu.
- T2.6 Socket.IO server that accepts only valid sessions.
- T2.7 Script `set-password`.

**Accept:** PRD §6.2. Tests: duplicate email and username, wrong login, expired session, logout kills the session and socket, foreign origin refused, `{ "$ne": null }` as password refused.

### Phase 3 — Profiles and social graph
- T3.1 Storage adapter, upload middleware, `media` model, image type check, `GET /media/:id`.
- T3.2 Profile endpoints and page `/u/:username`, `/settings/profile`.
- T3.3 Avatar and cover upload.
- T3.4 Follow with counters in a transaction, follower and following lists.
- T3.5 Block: model, endpoints, `policies/`.
- T3.6 Cursor helper, first use in the lists.

**Accept:** PRD §6.3, §6.8. Tests: no self-follow, 20 parallel follows count once, block removes follows, profile of a blocked person gives 404, fake image refused.

### Phase 4 — Communities
- T4.1 Models `Community`, `CommunityMember`; role policy.
- T4.2 Create, details, edit, archive, delete.
- T4.3 Directory with search and category.
- T4.4 Join, leave, request, approve, reject.
- T4.5 Member list, moderators.
- T4.6 Pages: directory, new, community, about, members, settings.

**Accept:** PRD §6.4. Tests: whole role matrix, private data hidden, owner can't leave, counts stay correct.

### Phase 5 — Posts and media
- T5.1 `Post` model, `canViewPost` and `visiblePostsFilter`.
- T5.2 Videos and several images, file type check.
- T5.3 Create, read, edit, delete; attach media in a transaction.
- T5.4 Media follows the visibility of its post.
- T5.5 `/create` with progress, preview, alt text, retry; `/post/:postId`; post component.
- T5.6 Cleanup job. It also deletes avatars and covers that were uploaded but never saved.
- T5.7 Larger uploads through the Next.js proxy (`proxyClientMaxBodySize`, the default is 10 MB).
- T5.8 Deleting a community or making it private also changes its posts, and `postCount` for communities.

**Accept:** PRD §6.5, §6.14. Tests: foreign media can't be attached, private media gives 404 to others, oversized and fake files refused, cleanup spares used files.

### Phase 6 — Feeds and interactions
- T6.1 Home, following, explore, and sorting for communities (their list of posts exists since Phase 5).
- T6.2 `hotScore`, also for the posts that already exist.
- T6.3 Likes and bookmarks, with immediate feedback in the UI.
- T6.4 Comments and replies. Authors who left a private community still see their post, but must not see the comments of others.
- T6.5 Pages `/home`, `/following`, `/explore`, `/bookmarks`; endless list with a "Load more" button as fallback.

**Accept:** PRD §6.6, §6.7. Tests: no duplicates when posts arrive between pages, each visibility rule in each feed, parallel likes count once, queries use an index (`explain`).

### Phase 7 — Search and discovery
- T7.1 Search users, communities, posts; indexes; page `/search`.
- T7.2 (P1) `/trending`.
- T7.3 (P1) Filters, suggestions, recent searches.

**Accept:** PRD §6.9. Tests: private, removed and blocked content never appears, special characters are harmless.

### Phase 8 — Direct messages
- T8.1 `Conversation`, `Message`; REST endpoints.
- T8.2 Socket events with checks and limits.
- T8.3 Chat pages: list, conversation, composer, older messages.
- T8.4 Seen, typing, presence.
- T8.5 Reconnect: fill gaps, resend without duplicates, connection notice.

**Accept:** PRD §6.11. Tests: outsider can't join, read or send; a block works during a chat; same `clientMessageId` twice gives one message; history is complete after a lost connection.

### Phase 9 — Notifications and groups
- T9.1 `Notification`, `notify()`, calls from follow, like, comment, reply, membership, message.
- T9.2 List, unread count, mark read.
- T9.3 (P1) Live delivery.
- T9.4 (P1) Group chats. `type` and `participants` in `conversations` are prepared.

**Accept:** PRD §6.13, §6.12. Tests: only own notifications, like–unlike–like gives one, none for own actions or blocked people, removed group member gets nothing.

### Phase 10 — Reports, moderation, privacy
- T10.1 Report dialog and endpoint for posts, comments, users, communities, messages.
- T10.2 Community queue and actions.
- T10.3 Platform queue `/admin/reports`, suspension, script `make-admin`.
- T10.4 `moderationActions` for each action, in the same transaction.
- T10.5 Change password, deactivate, delete account. This needs a way to hand over a community to another member.
- T10.7 Ban, unban and mute members (the status `banned` is already respected everywhere since Phase 4).
- T10.6 (P1) `/settings/privacy` exists since Phase 3 with the blocked people. Preferences, sessions, profile visibility.

**Accept:** PRD §6.15, §6.16. Tests: moderator of one community has no power in another, moderator can't ban the owner, each action is recorded.

### Phase 11 — Quality
- T11.1 All QA scenarios of PRD §15, results in `TEST_REPORT.md`.
- T11.2 Security review: access, uploads, sockets, headers, logs, packages.
- T11.3 Query review with realistic amounts of data.
- T11.4 Accessibility and responsive check. Decide about automated browser tests.

**Accept:** main user journeys work; no open critical problem.

### Phase 12 — Demo
- T12.1 Demo data script with own or freely licensed media.
- T12.2 Landing page with real screenshots, UI polish.
- T12.3 README tested on a fresh copy, demo steps, known limits, interview notes.

**Accept:** another developer can run it from the README; no false claims.

## 3. Moved P1 tasks

None yet. A P1 task that is skipped in its phase is listed here, never silently dropped (PRD §14).

## 4. At the end of each phase

Tests and results → `PROGRESS.md` → commit and push → summary with known issues and interview concepts → ask for approval.
