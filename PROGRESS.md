# PROGRESS.md — CreatorHub

**Current phase:** Phase 8 is built and tested. Phase 9 (notifications and groups) is next, after the owner's approval.

**Last updated:** 2026-12-20

## 1. Phases

| Phase | Name | Status |
|---|---|---|
| 0 | Planning | Completed |
| 1 | Foundation and design system | Completed |
| 2 | Database and login | Completed |
| 3 | Profiles and social graph | Completed |
| 4 | Communities | Completed |
| 5 | Posts and media | Completed |
| 6 | Feeds and interactions | Completed |
| 7 | Search and discovery | Completed |
| 8 | Direct messages | Completed |
| 9 | Notifications and groups | Not started |
| 10 | Reports, moderation, privacy | Not started |
| 11 | Quality | Not started |
| 12 | Demo | Not started |

Status: Not started, In progress, Waiting for approval, Completed, Blocked.

## 2. What works

List only things that are built and tested.

| Feature | Date | Tested how |
|---|---|---|
| API foundation: health check, one error format, origin check, security headers, checked settings | 2026-12-20 | 7 automated tests. Also started with wrong settings and a used port |
| `/api` proxy from Next.js to Express | 2026-12-20 | curl and browser, also with the API stopped and started again |
| Design tokens, light and dark theme, 8 community colors | 2026-12-20 | Contrast of 48 color pairs and 8 tabs calculated, all pass |
| UI components and `/design` page | 2026-12-20 | Browser |
| Navigation for desktop, tablet, phone | 2026-12-20 | Browser at 1280, 768 and 375 px, skip link with the keyboard |
| Landing page, basic version | 2026-12-20 | Browser at 1280 and 375 px, tabs with the arrow keys |
| Not-found page and crash page | 2026-12-20 | Browser |
| Local MongoDB 9.0.9 as a replica set, started by `npm run dev` and `npm test` | 2026-12-20 | Transaction test. Stopped and started again while the API was running |
| Register, login, logout, sessions, limits against guessing | 2026-12-20 | Automated tests and the whole flow in the browser |
| Socket.IO server that accepts only logged-in users of our own website | 2026-12-20 | Automated tests, and a connection from the browser |
| Login and register pages, account menu, private pages, navigation for visitors | 2026-12-20 | Browser at 1280, 768 and 375 px, both themes, keyboard |
| `npm run set-password` for a forgotten password | 2026-12-20 | Run with a real and an unknown user |
| Profiles: view, edit, website, avatar and cover picture | 2026-12-20 | Automated tests and browser, also with a 5000 x 3000 picture, a fake picture and a dangerous link |
| Private file storage with a check of the real file type | 2026-12-20 | Automated tests with fake, too large and foreign files |
| Follow, unfollow, follower lists | 2026-12-20 | Automated tests, also 20 requests at the same time. Browser |
| Block, unblock, list of blocked people | 2026-12-20 | Automated tests, also following and blocking at the same moment. Browser from both sides |
| Communities: start, settings, pictures, rules, archive, delete | 2026-12-20 | Automated tests and browser |
| Joining, leaving, requests for private communities | 2026-12-20 | Automated tests, also many people at the same moment. Browser from both sides |
| Roles: owner, moderator, member | 2026-12-20 | Automated tests of 6 actions with 8 kinds of people |
| List of communities with search, category and sorting; communities on profiles | 2026-12-20 | Automated tests and browser |
| Posts with text, up to 4 pictures or one video, on the own profile or in a community | 2026-12-20 | Automated tests and browser, with real WebM and MP4 recordings |
| Editing and deleting own posts, page of a post, lists on profiles and in communities | 2026-12-20 | Automated tests and browser |
| Who sees a post: one rule for posts, lists and files | 2026-12-20 | Automated tests: 13 kinds of viewers, 3 places, every way to reach a post |
| Large uploads through the Next.js proxy | 2026-12-20 | 50 MB, fast and slowly in 42 seconds. 61 MB is refused |
| Cleanup of unused files | 2026-12-20 | Automated tests, also publishing during the cleanup |
| Feeds: home, following, explore, and sorting by latest or popular | 2026-12-20 | Automated tests for content, privacy and paging. Browser |
| Speed of the feeds | 2026-12-20 | Measured with 50,000 posts: under 10 ms. Found and fixed a missing index (362 ms) |
| Likes and saved posts | 2026-12-20 | Automated tests, also many at the same moment and during deleting. Browser |
| Comments with replies, editing, deleting | 2026-12-20 | Automated tests, also answering during deleting. Browser |
| Search for people, communities and posts, with suggestions and recent searches | 2026-12-20 | Automated tests for privacy, Hindi, accents and special characters. Browser |
| Trending posts and communities, today and this week | 2026-12-20 | Automated tests and browser |
| Private messages: live, saved, history, unread number | 2026-12-20 | Automated tests and browser with two people |
| Seen, typing and online status | 2026-12-20 | Automated tests and browser with two people |
| Lost connection: missed messages are loaded, failed ones are sent again | 2026-12-20 | Automated tests. Browser with the server stopped and started |

Automated tests: 157, all pass (`npm --prefix backend test`).

Notifications exist only as a page that says "This page isn't built yet".

## 3. Decisions

- **2026-12-20** The owner approved the design, sessions in MongoDB, no password recovery by email in the MVP, and installing MongoDB.
- **2026-12-20** The owner decided: every finished and verified phase is committed and pushed to GitHub before the next one starts.

## 4. Known issues

| ID | Issue | Severity | Status |
|---|---|---|---|
| B1 | Smart App Control blocks Next.js 16.5.3, so 16.5.2 is used | Low | Watching. See `TECH_STACK.md` §8 |

| B2 | Someone who knows an email can block its login for 15 minutes with 10 wrong passwords | Low | Accepted for the MVP. The alternative is unlimited guessing |
| B3 | Login limits are counted in memory, so a restart of the API resets them | Low | Accepted. Fine for one server |

| B4 | Pictures that were uploaded but never saved stay on the disk | Low | Fixed in Phase 5 by the cleanup job |
| B5 | With many blocked people (thousands), list queries get slower, because all their IDs are part of the query | Low | Accepted. Measure in Phase 11 |

| B6 | The search in the list of communities reads all active communities | Low | Fixed in Phase 7 by the search words |

| B7 | Node.js stops uploads after 5 minutes, so 60 MB need about 1.6 Mbit/s | Low | Accepted. The limit protects the server against very slow connections |
| B8 | Videos keep hidden data, for example the place where they were filmed | Medium | The form warns about it. Removing it needs ffmpeg (P1) |

| B9 | Online status and the message speed limit are kept in memory, so only one API server can run | Low | Accepted. More servers would need Redis |

## 5. Moved P1 tasks

None.

## 6. Log

- **2026-12-20** Read the PRD. Wrote the project docs in the style of `knowbase-ai`. Built Phase 1.
- **2026-12-20** Built Phase 8.
- **2026-12-20** Built Phase 7.
- **2026-12-20** Built Phase 6.
- **2026-12-20** Built Phase 5.
- **2026-12-20** Built Phase 4.
- **2026-12-20** First commit on GitHub with Phases 1 to 3.
- **2026-12-20** Built Phase 3. Found and fixed in the browser: "Save" before a big picture was ready lost the picture without a message.
- **2026-12-20** Built Phase 2. No screen uses the socket yet; that comes with messages in Phase 8.
