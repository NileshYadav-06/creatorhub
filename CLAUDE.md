# CLAUDE.md — CreatorHub

Real-time community and creator platform: communities, creator profiles, text/image/video posts, feeds, search, live messaging, notifications and moderation. It is a portfolio project, so the owner must be able to explain every decision in an interview.

## 1. Source of truth

Read in this order. Read only the sections a task needs.

| File | Answers |
|---|---|
| `CREATORHUB_PRD.md` | What we build, and its priority (P0/P1/P2) |
| `TECH_STACK.md` | Which technologies and packages, and why |
| `ARCHITECTURE.md` | How it fits together: data model, permissions, sockets, media |
| `API.md` | Every endpoint and socket event |
| `DESIGN_SYSTEM.md` | Colors, type, components, UI copy |
| `IMPLEMENTATION_PLAN.md` | What to build next, with acceptance criteria |
| `PROGRESS.md` | What is done and verified, known issues |

If two files conflict, or a requirement is unclear, explain it and ask before a major change.

## 2. Commands

```powershell
npm --prefix backend run dev      # API on http://localhost:4100
npm --prefix frontend run dev     # Web app on http://localhost:3100
npm --prefix backend test         # Backend tests, on the separate database creatorhub_test
npm --prefix backend run db:stop  # Stops MongoDB. "dev" and "test" start it by themselves
npm --prefix frontend run build   # Catches frontend build errors
```

Ports 3000 and 4000 belong to another project (`knowbase-ai`) on this computer. Never use or stop them.

## 3. Hard rules

- JavaScript and JSX only. No TypeScript.
- No paid services or APIs. No Redis, queues, cloud media or other infrastructure without approval.
- No new package without a real need. Explain it, then add it to `TECH_STACK.md`.
- Build one phase at a time. Don't add features that are not in the PRD.
- Don't rewrite or restyle working code that is unrelated to the task.
- Never say something works without testing it. Never hide a failing test.
- Commit and push to GitHub (`main`) as soon as a phase is finished and verified, before the next one starts. Between phases, commit only when the owner asks.
- Never commit secrets. Check the staged files before every commit.
- Commits and pull requests show only the owner as author: no co-author and no "Generated with" lines.
- Never delete or reset existing data without approval.

## 4. Code conventions

**Backend** (`backend/src`, ES modules): route → controller (HTTP only) → service (logic, uses Mongoose directly). There is no repository layer.
- File names: `post.routes.js`, `post.controller.js`, `post.service.js`, `post.schema.js` (zod), `Post.js` (model).
- Throw `AppError(status, code, message, fields?)`. One error handler turns it into `{ error: { code, message, fields? } }`.
- Read settings only through `config/env.js`, never `process.env`.
- Lists of public fields are written out (like `toOwnUser`), never `...user`. So a new private field can't leak.
- Express 5 forwards errors of async handlers itself, so no `try/catch` just to call `next(err)`.

**Frontend** (`frontend/src`, App Router, `@/` = `src/`):
- API calls in the browser go through `lib/api.js`. Server components use `getCurrentUser()` from `lib/current-user.js`.
- Pages that need a login go in `app/(app)/(private)`, and their path in the `matcher` of `proxy.js`.
- Server components by default. Use `"use client"` only for state, effects or browser APIs.
- Server components load data with `fetchFromApi()` from `lib/server-api.js`. It returns `null` for 404; then call `notFound()`.
- Lists that load more use `usePagedList()` and `LoadMore`. Forms with pictures use `usePictureChanges()`. Buttons that change at once (like, save) use `useOptimisticToggle()`.
- Use design tokens (`bg-surface`, `text-muted`), never raw hex colors or Tailwind's default palette.
- Reuse `components/ui` before creating a component.

**Both:** write code like a normal developer would, easy to read for someone who is learning.
- Choose the simple solution. No unnecessary code, helpers or abstractions.
- Clear names, one responsibility per function.
- Short, normal comments of one or two lines, only where the reason isn't obvious. Longer explanations belong in `ARCHITECTURE.md`.

## 5. Security rules

Every one of these has caused real leaks in real products:

1. The user is always `req.user` or `socket.data.user`. Never trust a user ID from the client.
2. Every query that returns posts goes through `services/postVisibility.service.js`: feeds, search, trending, bookmarks, comments, media, notifications. Never query `Post` directly to show something. The rules are in `ARCHITECTURE.md` §7.
3. Something the user may not see returns **404**, not 403, so its existence isn't revealed. Use 403 only when they can see it but may not change it.
4. Every socket event checks login, conversation membership and the payload. Joining a room once is not enough.
5. Hiding a button is not authorization.
6. Validate body, query and params with zod. Never pass a raw request object into a MongoDB query (operator injection such as `{ "$ne": null }`).
7. Uploaded files are private by default and are served only through the media endpoint.
8. Never log passwords, cookies, tokens, message text or private posts.

## 6. Data rules

- Choices for communities exist twice: `backend/src/lib/communityOptions.js` and `frontend/src/lib/communities.js`. Change both.
- Duplicates are prevented by unique indexes, not by "check first, then insert".
- Counters (`likeCount`, `memberCount`, ...) change in the same transaction as the record they count.
- Likes and comments change the post only through `changePostCounts()` in `lib/hotScore.js`.
- A new way to sort or filter a list needs a matching index. Check it with `explain`, like in `tests/feeds.test.js`.
- Lists use cursor pagination. No `skip`, and never an unlimited list.
- No arrays that can grow without a limit inside a document.

## 7. Workflow

Before a phase: read its section in the plan, explain the approach briefly, list the files.
During: one feature at a time, with its tests. Include tests where another user tries to get access.
UI work: handle loading, empty, error and success. Check 375, 768 and 1280 px, the keyboard, and both themes.
After: run all tests, update `PROGRESS.md` (and `API.md` / `ARCHITECTURE.md` if something changed), then report what was built, how it works, test results, known issues and the interview concepts. Commit and push the phase. Ask before starting the next phase.

## 8. Communication

The owner is learning full-stack development. Use simple English and practical examples, say why something is needed, and point out interview concepts. Don't overload with detail.
