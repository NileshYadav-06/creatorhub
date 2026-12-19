# CREATORHUB — PRODUCT REQUIREMENTS DOCUMENT (PRD)

**Version:** 1.0 | **Status:** Draft for technical planning  
**Product:** Real-Time Community & Creator Platform  
**Architecture direction:** MERN — Next.js/React, Node.js, Express.js, MongoDB  
**Cost principle:** Free-first; no mandatory paid APIs or infrastructure

# 1. Product Overview

## 1.1 Vision
CreatorHub is a community and creator platform where people discover communities, publish content, build an audience, participate in discussions, and communicate in real time. It combines community discussions, creator profiles, social feeds, and real-time messaging into one coherent product. It should take inspiration from useful product patterns without cloning Reddit, Discord, Instagram, or any single platform.

## 1.2 Product promise
**A place to find your people, share what you create, and keep the conversation going.**

Users can:
- Create an account and public creator profile.
- Discover, create, join, and participate in communities.
- Publish text, image, and video posts.
- Browse personalized, following, explore, and community feeds.
- Like, comment, reply, follow, bookmark, and share content.
- Search for people, communities, and posts.
- Discover trending posts and communities.
- Receive in-app notifications.
- Send real-time one-to-one messages and participate in group conversations.
- Report inappropriate content and use authorized moderation tools.

## 1.3 Problem
Community participation, creator publishing, content discovery, and direct conversations are often fragmented across separate products. CreatorHub brings these workflows together so users can discover relevant communities, contribute content, build relationships, and continue conversations in one place.

# 2. Goals, Non-Goals, and Success Measures

## 2.1 Goals
1. Deliver authentication and creator profiles.
2. Support community creation, membership, and participation.
3. Support text, image, and video posts.
4. Provide personalized, following, and community feeds.
5. Implement likes, comments, replies, follows, and bookmarks.
6. Deliver search and trending discovery.
7. Provide real-time direct and group messaging.
8. Deliver persistent in-app notifications.
9. Provide community moderation and content reporting.
10. Demonstrate MongoDB data modeling, REST APIs, authorization, real-time communication, and media handling.

## 2.2 Non-goals for the first release
- Livestreaming or video calls.
- Full-scale video editing.
- Paid subscriptions, creator payouts, or payment processing.
- Advertising or ad targeting.
- Machine-learning recommendation models.
- End-to-end encrypted messaging.
- Public anonymous posting.
- Voice servers.
- Native mobile applications.
- Automated AI moderation.

These can be considered after the core product is stable.

## 2.3 Success measures
- A new user can register, complete a profile, join a community, and publish a post.
- Users can find content through feeds, community pages, and search.
- Interactions persist and display correct counts.
- Direct and group messages are delivered and persisted.
- Notifications link to relevant activity.
- Users cannot access resources without permission.
- Reports reach an authorized moderation workflow.
- Core workflows work on desktop and mobile.
- The project runs locally without paid services using the README.

# 3. Users and Roles

## 3.1 User groups
- **Community members:** Join interest-based groups and participate in discussions.
- **Creators:** Publish content and build an audience.
- **Community moderators:** Keep assigned communities organized and safe.
- **Platform administrators:** Manage platform-level reports, users, and safety.

## 3.2 Roles
| Role | Permissions |
|---|---|
| Visitor | Browse public pages and content allowed by visibility rules |
| Registered user | Manage own profile, follow users, join communities, publish and interact |
| Community member | Participate in joined communities |
| Community moderator | Moderate content and members in assigned communities |
| Community owner | Manage settings, moderators, membership, and community content |
| Platform admin | Platform-level user, community, and report administration |

All authorization must be enforced on the backend. Hiding a frontend button is not authorization.

# 4. UX and Design Principles

- Premium, distinctive, product-led interface.
- Clear hierarchy, readable content, and intentional whitespace.
- Responsive desktop, tablet, and mobile layouts.
- Useful loading, empty, error, and success states.
- Accessible labels, keyboard navigation, focus states, and appropriate contrast.
- Consistent global design tokens.
- Avoid generic AI-dashboard styling, excessive gradients, glow, glassmorphism, cramped layouts, and unnecessary animation.
- Do not copy another platform's visual identity.
- Final theme, typography, colors, and component approach are approved during design foundation.

# 5. Information Architecture and Proposed Routes

| Route | Purpose |
|---|---|
| `/` | Public landing page |
| `/explore` | Discover communities and content |
| `/trending` | Trending posts and communities |
| `/search` | Search results |
| `/communities` | Community directory |
| `/communities/:slug` | Community feed |
| `/communities/:slug/about` | Community details and rules |
| `/communities/:slug/members` | Members, subject to privacy |
| `/u/:username` | Public creator profile |
| `/post/:postId` | Post detail and discussion |
| `/bookmarks` | Saved posts |
| `/following` | Followed creators' posts |
| `/notifications` | In-app notifications |
| `/messages` | Conversation list |
| `/messages/:conversationId` | Conversation |
| `/create` | Post creation |
| `/settings/profile` | Profile settings |
| `/settings/account` | Account and security |
| `/settings/privacy` | Privacy controls |
| `/settings/notifications` | Notification preferences |
| `/admin/reports` | Authorized moderation interface |

# 6. Functional Requirements

Priorities: **P0 = first complete MVP**, **P1 = important follow-up**, **P2 = future enhancement**.

## 6.1 Landing page and onboarding — P0
- Explain the product and its benefits.
- Show truthful product screenshots or previews.
- Provide clear sign-up and login actions.
- Explain communities, creator profiles, publishing, and conversations.
- Responsive navigation and footer.
- No fake customer logos, testimonials, or unsupported claims.

**Acceptance:** Visitors understand the product; navigation and CTAs work; page is responsive and accessible.

## 6.2 Authentication and account lifecycle — P0
- Registration, login, logout.
- Secure password hashing if password authentication is selected.
- Session/token lifecycle and expiration.
- Protected frontend routes and backend APIs.
- Safe duplicate-account and invalid-credential handling.
- Password recovery if included in the approved auth design.
- Account deactivation/deletion workflow.
- Rate limiting for sensitive authentication endpoints.

**Acceptance:** Protected APIs reject unauthenticated users; logout invalidates the session as designed; credentials are never exposed.

## 6.3 User profiles and creator identity — P0
Fields: unique username, display name, avatar, bio, optional cover image, optional website/social links, join date, follower/following counts, posts, and communities (subject to privacy).

Features:
- View and edit own profile.
- Upload/change avatar and cover image.
- Follow/unfollow creators.
- View follower and following lists.
- Prevent self-follow and duplicate follows.
- Enforce username uniqueness and reserved names.
- Optional profile visibility settings (P1).

**Acceptance:** Users edit only their own profile; profile data and follow counts remain consistent.

## 6.4 Communities — P0
- Create community with name, unique slug, description, category, avatar, optional cover, and rules.
- Public or private visibility.
- Browse and search communities.
- Join/leave public communities.
- Request access to private communities.
- Owners/moderators approve or reject requests.
- Community feed, details, member list, and member count.
- Assign/remove moderators.
- Edit settings based on role.
- Archive/delete with confirmation and defined data handling.

Membership states: not a member, pending, member, banned/blocked.

**Acceptance:** Private content is inaccessible to unauthorized users; only authorized roles manage settings and members; counts and roles remain correct.

## 6.5 Posts and publishing — P0
Types: text, image with caption, video with caption.

- Publish to a community or personal/profile feed according to approved visibility rules.
- Edit/delete own posts.
- Attach validated media.
- Optional tags.
- Image alt text/description.
- Display author, timestamp, content, media, community, and interaction counts.
- Handle upload/publish failure without broken published records.

Lifecycle: draft (optional P1), publishing, published, failed, deleted/removed.

**Acceptance:** Supported post types publish; unauthorized edits/deletions fail; post visibility follows account/community permissions.

## 6.6 Feeds — P0
Feed types:
1. Home feed: relevant posts from joined communities and followed creators.
2. Following feed: followed creators.
3. Community feed: posts in a selected community.
4. Explore feed: public discoverable content.

Requirements:
- Cursor or page-based pagination.
- Stable ordering and no duplicate items.
- Simple latest/popular sorting where useful.
- Empty/loading/error states.
- Respect blocks, private communities, membership, deleted posts, and visibility.
- Do not load the entire feed at once.
- MVP ranking uses transparent recency and engagement rules, not ML.

**Acceptance:** Each feed contains only accessible posts; pagination is stable.

## 6.7 Likes, comments, replies, bookmarks — P0
**Likes:** Like/unlike; prevent duplicates; accurate counts.  
**Comments:** Add comments, reply to comments, edit/delete own comments, show counts, paginate long discussions.  
**Bookmarks:** Save/remove posts, private bookmark list visible only to owner.

**Acceptance:** State persists after refresh; duplicate records are prevented; inaccessible/deleted posts are handled safely.

## 6.8 Follow system — P0
- Follow/unfollow users.
- View followers/following.
- Prevent duplicate relationships and self-follow.
- Update counts.
- Use follow graph in following feed.
- Respect blocks and privacy.

## 6.9 Search and discovery — P0 basic, P1 enhancements
Search:
- Users and creators.
- Communities.
- Posts.

P0: search input/results, matching username/display name/community name/post text, permission-aware results, empty/error states.  
P1: filters, suggestions, recent searches, improved relevance and indexes.

**Acceptance:** Search never exposes private content; results link to the correct resource.

## 6.10 Trending — P1
- Trending posts and popular/growing communities.
- Time windows such as today and this week.
- Transparent ranking based on recent engagement and recency.
- Exclude removed, private, blocked, or inaccessible content.
- Do not label simple engagement sorting as AI recommendations.

## 6.11 Real-time direct messaging — P0
Technology direction: Socket.IO; messages persist in MongoDB.

- Start one-to-one conversations where permissions allow.
- Send/receive messages in real time.
- Persist and load history.
- Timestamps and delivery state where supported.
- Read/seen state.
- Online/offline presence.
- Typing indicators.
- Reconnect and temporary network-loss handling.
- Paginate older messages.
- Authorize conversation access and enforce blocks/message permissions.

Initial event concepts:
- `connection`
- `join_conversation`
- `send_message`
- `receive_message`
- `message_seen`
- `user_online`
- `user_offline`
- `typing_start`
- `typing_stop`

Every socket event must authenticate the user and verify conversation membership. Client-supplied user IDs are not trusted.

**Acceptance:** Messages arrive without refresh, persist after reconnect, and cannot be read/sent by unauthorized users.

## 6.12 Group conversations — P1
- Create group conversation.
- Add eligible participants.
- Group name and optional image.
- Participant list.
- Authorized members can leave.
- Define who can add/remove participants.
- Persist group messages.
- Enforce membership on REST and socket operations.

**Acceptance:** Only members access history; removed members cannot access future events.

## 6.13 Notifications — P0 in-app, P1 real-time enhancements
Events:
- New follower.
- Post like.
- Comment/reply.
- Community membership approval/rejection.
- Community invitation or moderation action where applicable.
- New direct message.
- Group activity (if enabled).
- Mention in post/comment (if mentions are implemented).

Requirements:
- Persist notifications.
- Unread count.
- Mark one/all as read.
- Link to relevant resource.
- Respect preferences.
- Prevent duplicates on retried operations.
- P1: real-time delivery, grouping, pagination, per-event preferences.

**Acceptance:** Notifications survive refresh, read state is correct, and users only see their own.

## 6.14 Media upload and processing — P0 basic, P1 enhancements
- Image/video uploads with configurable limits.
- Validate MIME type and file content where practical.
- File-size limits and safe unique storage names.
- Store media metadata.
- Associate media with post/profile.
- Upload progress and failure states.
- Restrict access by post/community visibility.
- Clean up orphaned media after deletion according to retention rules.

P1: image resizing, thumbnails, video thumbnail/metadata extraction, optimization, retries, cleanup jobs.

Free-first approach:
- Local filesystem storage for development.
- Keep a storage adapter boundary for future providers.
- No paid media service required for MVP.
- Document local filesystem limitations for multi-instance production deployment.

**Acceptance:** Invalid/oversized files are rejected; failed uploads do not create broken posts; private media is not publicly exposed.

## 6.15 Reporting, blocking, and moderation — P0 basic, P1 expanded
Users can report posts, comments, users, communities, and messages subject to a clear privacy/moderation policy.

Report fields: target type/ID, reason, optional description, reporter, timestamp, status.

Community owners/moderators:
- Review reports in their community.
- Remove/restore community content where authorized.
- Warn or mute members where implemented.
- Ban/unban members.
- Review membership requests.

Platform admins:
- Review platform-level reports.
- Take authorized platform-level actions.
- Suspend accounts/remove content under documented policy.

Blocking:
- Block/unblock users.
- Prevent or limit unwanted interactions.
- Respect blocks across feeds, profiles, search, and messaging according to approved policy.

**Acceptance:** Reports are reviewable; moderation is permission-checked and audited; users cannot moderate outside their authority.

## 6.16 Settings and privacy — P1
- Edit profile/account details.
- Change password/manage auth methods.
- Notification preferences.
- Profile visibility where supported.
- Manage blocked users.
- Review active sessions where supported.
- Request account deletion.
- Define treatment of public posts/community content after deletion.

All privacy settings must be enforced by backend logic.

# 7. Real-Time System Requirements

- Authenticate socket connections.
- Associate socket identity with authenticated user on the server.
- Never trust a client-provided user ID.
- Authorize room joins against conversation membership.
- Validate event payloads and rate-limit abusive patterns.
- Handle disconnects/reconnects.
- Persist messages before acknowledging successful send.
- MongoDB is the source of truth for message history; Socket.IO transports live events, not permanent storage.
- Use stable message IDs and duplicate-send protection/idempotency.
- Recover missed messages from the database after reconnect.
- Define timestamp and ordering behavior.

# 8. Proposed MongoDB Collections

| Collection | Purpose |
|---|---|
| `users` | Authentication identity and account state |
| `communities` | Community metadata, visibility, owner, rules |
| `communityMembers` | Membership, role, membership state |
| `posts` | Text/media references, author, community, visibility |
| `comments` | Post comments and threaded replies |
| `likes` | User-to-post likes |
| `follows` | Follower-to-followed relationships |
| `bookmarks` | Private saved posts |
| `conversations` | Direct/group metadata and members |
| `messages` | Persisted conversation messages |
| `notifications` | User notifications and read state |
| `reports` | Submitted reports and review state |
| `moderationActions` | Auditable moderation history |
| `blocks` | User blocking relationships |

Data rules:
- Use references for high-growth or independently queried relationships where appropriate.
- Avoid unbounded arrays for messages, followers, likes, or members.
- Add unique compound indexes for duplicate likes, follows, bookmarks, and memberships.
- Add query indexes for feeds, membership, conversation history, and notifications.
- Paginate large collections.
- Define deletion and cleanup behavior.
- Use transactions when multi-write consistency requires them and the MongoDB deployment supports them.
- Store timestamps consistently.
- Keep secrets out of public profile data.

# 9. REST API Architecture

Use a versioned API prefix such as `/api/v1`.

| API group | Responsibilities |
|---|---|
| `/auth` | Register, login, logout, current user |
| `/users` | Profile, followers/following, block actions |
| `/communities` | Create, browse, join/leave, membership requests |
| `/posts` | Create/read/update/delete, feed |
| `/posts/:id/likes` | Like/unlike |
| `/posts/:id/comments` | List/create comments |
| `/comments/:id` | Edit/delete own comment |
| `/bookmarks` | Save/remove/list |
| `/search` | Search users, communities, posts |
| `/trending` | Trending content |
| `/conversations` | Create/list conversations |
| `/conversations/:id/messages` | Message history and send fallback |
| `/notifications` | List and read state |
| `/reports` | Submit/review reports |
| `/moderation` | Authorized moderation actions |
| `/settings` | Privacy and notification preferences |

For every endpoint document method/path, auth requirement, authorization, validation, request/response shape, errors, and pagination.

# 10. Non-Functional Requirements

## Security
- Modern password hashing.
- Protected APIs and socket connections.
- Input validation.
- Server-side authorization and cross-user isolation.
- File validation and size limits.
- Secure environment variables.
- Deliberate CORS configuration.
- Rate limiting for auth, posts, messaging, and reports.
- No sensitive stack traces, secrets, or private content in logs.
- Common web vulnerability protections.
- Auditable moderation actions.
- Secure cookie/session settings for deployment.

## Performance
- Paginate feeds, comments, notifications, and messages.
- Index actual query patterns.
- Avoid N+1 database access.
- Optimize images and create thumbnails where feasible.
- Avoid unnecessary large media downloads.
- Target socket events to relevant rooms.
- Measure before adding caching or infrastructure.

## Reliability
- Persist messages before successful acknowledgement.
- Handle socket reconnects.
- Handle media failures.
- Prevent duplicate interactions.
- Use consistent API errors.
- Log operational errors without sensitive user content.
- Provide loading and retry states.

## Compatibility and maintainability
- Modern desktop browsers and responsive mobile/tablet browsers.
- Keyboard support for core workflows.
- JavaScript/JSX; no TypeScript unless approved.
- Clear frontend/backend separation.
- Small, understandable modules.
- Avoid unnecessary dependencies and abstractions.
- Keep docs and environment examples current.

# 11. Proposed Technology Stack

Final versions/packages must be checked for compatibility during technical planning.

| Area | Proposed choice | Responsibility |
|---|---|---|
| Frontend | Next.js + React | Web app and routing |
| Language | JavaScript/JSX | Application code |
| Backend | Node.js + Express.js | REST APIs and business logic |
| Database | MongoDB | Application/content data |
| ODM | Mongoose (proposed) | MongoDB schemas and queries |
| Real-time | Socket.IO | Messaging, presence, typing |
| Authentication | Secure cookie session or approved token strategy | User identity |
| Validation | Zod or approved alternative | Request/event validation |
| Media | Local filesystem for development | Local media storage |
| Styling | CSS / approved styling approach | Design system |
| Testing | Suitable Node/API/browser test tooling | Automated verification |
| Version control | Git/GitHub | Source control |

Do not add Redis, queues, paid APIs, cloud media services, or other infrastructure without a real requirement and explicit approval.

# 12. Free-First Constraints

- Core local development and demo must not require paid services.
- Prefer open-source packages.
- Use local MongoDB where practical.
- Use local filesystem storage during development.
- Use Socket.IO for real-time communication.
- Verify current terms/quotas before relying on optional free hosting tiers.
- Never describe a free tier as unlimited or guaranteed.
- Maintain a local setup path even if hosted deployment is documented.

# 13. Phase-Wise Development Roadmap

## Phase 0 — Product and Technical Planning (P0)
Tasks:
- Review PRD and identify ambiguities/risks.
- Confirm MVP boundary.
- Finalize stack, architecture, collections, indexes, API contracts.
- Define Socket.IO authentication and room authorization.
- Define media storage.
- Create `CLAUDE.md`, `TECH_STACK.md`, `ARCHITECTURE.md`, `IMPLEMENTATION_PLAN.md`, and `PROGRESS.md`.
Deliverables: approved architecture, data relationship diagrams, flow diagrams, implementation plan.
Acceptance: decisions explained; no major assumptions silently made.

## Phase 1 — Foundation and Design System (P0)
Tasks:
- Initialize Next.js and Express.
- Configure JavaScript/JSX and environment variables.
- Establish frontend/backend communication.
- Set global CSS tokens, typography, responsive shell, navigation.
- Add backend health endpoint.
Acceptance: both apps run locally; health endpoint works; secrets excluded from Git; design tokens centralized.

## Phase 2 — Database and Authentication (P0)
Tasks:
- Configure MongoDB.
- Create user model.
- Registration/login/logout.
- Password hashing if applicable.
- Session lifecycle/current-user endpoint.
- Authentication middleware and rate limits.
- Socket authentication foundation.
Acceptance: auth works; protected APIs reject unauthenticated users; socket identity is server-verified.

## Phase 3 — Profiles and Social Graph (P0)
Tasks:
- Profile create/edit/view.
- Username uniqueness.
- Avatar/cover fields and upload foundation.
- Follow/unfollow and follower/following lists.
- Block/unblock foundation.
- Relevant indexes.
Acceptance: users edit only own profile; no duplicate/self follows; block rules documented and enforced.

## Phase 4 — Communities and Membership (P0)
Tasks:
- Community creation/details/rules.
- Public/private visibility.
- Browse/search communities.
- Join/leave public communities.
- Private membership requests and approval.
- Owner/moderator roles and settings.
Acceptance: private content protected; role checks enforced; membership state/counts consistent.

## Phase 5 — Posts and Media Upload (P0)
Tasks:
- Text/image/video post creation.
- Captions/tags/alt text.
- Local media storage and validation.
- Metadata and ownership.
- Edit/delete own posts.
- Post detail.
- Upload failure and orphan cleanup.
Acceptance: supported posts work; unauthorized changes fail; invalid files rejected; no broken published posts.

## Phase 6 — Feeds and Social Interactions (P0)
Tasks:
- Home, following, community, and explore feeds.
- Pagination and simple sorting.
- Like/unlike.
- Comments/replies and own-comment edit/delete.
- Bookmarks and saved posts page.
Acceptance: visibility rules respected; pagination stable; interactions persist; duplicates prevented.

## Phase 7 — Search and Discovery (P0 basic; P1 enhanced)
Tasks:
- Search users, communities, posts.
- Search results UI and indexes.
- P1 filters, suggestions, recent searches.
- P1 trending posts/communities using transparent ranking.
Acceptance: search respects permissions; results link correctly; trending excludes inaccessible/removed content.

## Phase 8 — Real-Time Direct Messaging (P0)
Tasks:
- One-to-one conversations.
- Socket.IO setup and socket authentication.
- Authorized room joins.
- Send/receive and persist messages.
- History and pagination.
- Presence, typing, seen state.
- Reconnect and missed-message recovery.
- Block/message permission checks.
Acceptance: live messages persist; reconnect recovers history; unauthorized room access rejected.

## Phase 9 — Group Conversations and Notifications (P1 group chat; P0 basic notifications)
Tasks:
- Notification model/event generation.
- Follow/like/comment/reply/membership notifications.
- Notification list, unread count, mark read.
- P1 real-time notification delivery.
- P1 group conversations, participant management, group metadata.
Acceptance: notifications are private and persistent; group history is member-only.

## Phase 10 — Reporting, Moderation, and Privacy (P0 basic; P1 expanded)
Tasks:
- Reports and review queue.
- Community moderation actions.
- Platform admin report workflow.
- Audit moderation actions.
- Block enforcement.
- P1 notification/privacy settings and account deletion.
Acceptance: reports reviewable; permissions enforced; actions audited; privacy rules consistent.

## Phase 11 — Quality, Security, and Performance (P0)
Tasks:
- Test auth and authorization.
- Test private communities and post visibility.
- Test uploads and duplicate interactions.
- Test socket room authorization and reconnects.
- Test notification ownership and moderation roles.
- API/UI tests, responsive/accessibility checks, index/query review.
Acceptance: critical user journeys pass; cross-user access tests pass; no unresolved critical security issue.

## Phase 12 — Portfolio Readiness and Demo (P0)
Tasks:
- UI polish and responsive refinement.
- Prepare realistic demo users/communities/content.
- Create demo workflow.
- README, environment docs, architecture diagrams, screenshots/demo recording.
- Document trade-offs and limitations.
- Prepare interview explanations.
Acceptance: another developer can run it locally; core workflows demonstrable; no false feature claims; technical decisions explainable.

# 14. MVP Definition of Done

First portfolio-ready MVP includes:
- Registration/login/logout and protected routes.
- User profiles and profile editing.
- Follow/unfollow.
- Public community creation and joining.
- Community roles and basic permissions.
- Text, image, and video publishing with validated local media handling.
- Home, following, community, and explore feeds.
- Likes, comments, replies, bookmarks.
- Basic search for users, communities, posts.
- Persistent one-to-one real-time messaging.
- Online/offline presence and typing indicators.
- Basic in-app notifications.
- Reporting and basic moderator actions.
- Responsive UI and backend authorization.
- README and local setup instructions.

Group messaging, advanced trending, enhanced search, rich media processing, expanded notification preferences, and advanced moderation may be deferred as P1 if time is constrained. They must remain tracked in the plan, not silently dropped.

# 15. QA Scenarios

## Account/profile
- Register, login, logout.
- Cannot edit another user's profile.
- Duplicate username rejected.
- Cannot follow self.

## Communities
- Create public community and join/leave.
- Private community hidden from unauthorized users.
- Only authorized owners/moderators manage members/settings.

## Posts/interactions
- Create text, image, video posts.
- Invalid/oversized media rejected.
- Cannot edit/delete another user's post.
- Duplicate likes/bookmarks prevented.
- Comments and replies persist.

## Feeds/search
- Feeds respect visibility/membership.
- Pagination has no duplicate items.
- Search does not reveal private content.

## Messaging
- Two authorized users exchange real-time messages.
- Messages persist after refresh.
- Unauthorized conversation room joins rejected.
- Reconnect restores missed history.
- Presence/typing recover sensibly.

## Notifications/moderation
- Notifications visible only to owner.
- Read state persists.
- Reports can be submitted.
- Only authorized moderators review/act.
- Moderation actions recorded.

## General
- Desktop/mobile layouts work.
- Loading/empty/error/success states exist.
- No secrets committed.
- README setup works on a clean local environment.

# 16. Risks and Mitigations

| Risk | Impact | Mitigation |
|---|---|---|
| Scope too large | Delayed MVP | Protect P0; track P1/P2 separately |
| Socket authorization incomplete | Privacy issue | Centralize socket auth and test room access |
| Feed queries slow | Poor UX | Pagination, indexes, query profiling |
| Media storage grows | Disk/performance issues | Limits, cleanup, thumbnails, storage adapter |
| Duplicate interactions | Incorrect counts | Unique indexes and idempotent operations |
| Private data leaks | Serious privacy issue | Backend authorization on every query |
| Reconnect loses messages | User trust | Persist first; recover from database |
| Moderation permissions too broad | Abuse risk | Explicit role matrix and audit trail |
| Free-tier limits change | Deployment disruption | Local setup and verify terms |

# 17. Open Decisions for Technical Planning

Claude must analyze and recommend before implementation:
1. Session cookies vs token strategy; explain browser security trade-offs.
2. Next.js rendering approach for public profiles/community pages and authenticated feeds.
3. MongoDB references vs embedded documents for each relationship.
4. Native MongoDB search option and when a separate search service is justified.
5. Local media storage abstraction and future deployment constraints.
6. Realistic video formats and upload limits.
7. Privacy/moderation policy for private messages.
8. Initial transparent feed-ranking formula.
9. P0 vs P1 notification events.
10. Viable free-first deployment path and its limitations.

# 18. Engineering Handoff Instructions

Before coding:
1. Read this complete PRD.
2. Identify ambiguities and technical risks.
3. Confirm MVP boundaries.
4. Recommend exact stack and package choices with reasons.
5. Produce `ARCHITECTURE.md` covering app structure, MongoDB relationships, APIs, Socket.IO, media, and authorization.
6. Produce `IMPLEMENTATION_PLAN.md` with small tasks, dependencies, affected files, and acceptance criteria.
7. Produce `PROGRESS.md`.
8. Create/update `CLAUDE.md` with project-specific rules.
9. Request approval for major decisions.

During development:
- Use JavaScript/JSX, not TypeScript, unless approved.
- Write readable, understandable code.
- Avoid unnecessary dependencies and abstractions.
- Do not introduce paid services/APIs.
- Do not build all phases at once.
- Do not modify unrelated working features.
- Test each meaningful feature.
- Update progress accurately.
- Explain important decisions in simple English.
- Never claim a feature is complete unless implemented and tested.

**Source of truth:** This PRD defines product requirements. Approved architecture and implementation documents define technical execution. Surface conflicts and ask before major changes.

# 19. Product Summary

CreatorHub combines creator identity, communities, text/image/video publishing, personalized and community feeds, social interactions, search and trending discovery, real-time direct/group conversations, presence, notifications, reporting, moderation, and privacy controls.

The objective is not to build the biggest social network. It is to build a coherent, reliable, polished product whose engineering decisions can be understood and explained in interviews.
