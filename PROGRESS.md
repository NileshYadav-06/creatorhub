# PROGRESS.md — CreatorHub

**Current phase:** Phase 3 is built and tested. Phase 4 (communities) is next, after the owner's approval.

**Last updated:** 2026-12-20

## 1. Phases

| Phase | Name | Status |
|---|---|---|
| 0 | Planning | Completed |
| 1 | Foundation and design system | Completed |
| 2 | Database and login | Completed |
| 3 | Profiles and social graph | Waiting for approval |
| 4 | Communities | Not started |
| 5 | Posts and media | Not started |
| 6 | Feeds and interactions | Not started |
| 7 | Search and discovery | Not started |
| 8 | Direct messages | Not started |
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

Automated tests: 56, all pass (`npm --prefix backend test`).

Home, Explore, Communities, Messages, Notifications and Saved exist only as pages that say "This page isn't built yet".

## 3. Decisions

- **2026-12-20** The owner approved the design, sessions in MongoDB, no password recovery by email in the MVP, and installing MongoDB.

## 4. Known issues

| ID | Issue | Severity | Status |
|---|---|---|---|
| B1 | Smart App Control blocks Next.js 16.5.3, so 16.5.2 is used | Low | Watching. See `TECH_STACK.md` §8 |

| B2 | Someone who knows an email can block its login for 15 minutes with 10 wrong passwords | Low | Accepted for the MVP. The alternative is unlimited guessing |
| B3 | Login limits are counted in memory, so a restart of the API resets them | Low | Accepted. Fine for one server |

| B4 | Pictures that were uploaded but never saved stay on the disk | Low | Open until the cleanup job in Phase 5 (T5.6) |
| B5 | With many blocked people (thousands), list queries get slower, because all their IDs are part of the query | Low | Accepted. Measure in Phase 11 |

## 5. Moved P1 tasks

None.

## 6. Log

- **2026-12-20** Read the PRD. Wrote the project docs in the style of `knowbase-ai`. Built Phase 1.
- **2026-12-20** Built Phase 3. Found and fixed in the browser: "Save" before a big picture was ready lost the picture without a message.
- **2026-12-20** Built Phase 2. No screen uses the socket yet; that comes with messages in Phase 8.
