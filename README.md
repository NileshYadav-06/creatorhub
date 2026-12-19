# CreatorHub

A real-time community and creator platform: communities, creator profiles, posts, and live conversations.

**Status:** in development. People can create an account, edit their profile with pictures, follow or block others, start, find and join communities, publish posts with pictures or video, like, comment on and save posts in their feeds, search everything, and write live private messages. Notifications follow in the next phase. See [PROGRESS.md](PROGRESS.md).

Built with Next.js, React, Node.js, Express, MongoDB and Socket.IO. No paid services are needed.

## Run it

You need Node.js 22.18 or newer, and MongoDB.

### MongoDB

1. Download MongoDB Community Server (version 9.0, package "zip") from https://www.mongodb.com/try/download/community.
2. Copy `bin/mongod.exe` from the ZIP file to `.mongodb/server/mongod.exe` in this project.

If MongoDB is already installed, set `MONGOD_PATH` in `backend/.env` instead. You don't have to start or configure anything: the backend starts its own MongoDB on port 27017, with the data in `.mongodb/data`.

### The apps

Install once:

```powershell
npm --prefix backend install
```
```powershell
npm --prefix frontend install
```

Start each one in its own terminal:

```powershell
npm --prefix backend run dev
```
```powershell
npm --prefix frontend run dev
```

Then open http://localhost:3100. The design system is at http://localhost:3100/design (development only).

No `.env` file is needed. The `.env.example` files show what can be changed.

If PowerShell says that running scripts is disabled, use `npm.cmd` instead of `npm`.

## Useful commands

Stop MongoDB (the data stays):

```powershell
npm --prefix backend run db:stop
```

Forgotten password: creates a new one for the user `maya` and logs them out everywhere:

```powershell
npm --prefix backend run set-password maya
```

## Test it

```powershell
npm --prefix backend test
```

The tests use their own database, `creatorhub_test`.

## Documents

| File | Content |
|---|---|
| [CREATORHUB_PRD.md](CREATORHUB_PRD.md) | Product requirements |
| [TECH_STACK.md](TECH_STACK.md) | Technologies and reasons |
| [ARCHITECTURE.md](ARCHITECTURE.md) | Structure, data model, permissions, decisions |
| [API.md](API.md) | Endpoints and socket events |
| [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md) | Colors, type, components |
| [IMPLEMENTATION_PLAN.md](IMPLEMENTATION_PLAN.md) | Phases and tasks |
| [PROGRESS.md](PROGRESS.md) | What is done |
| [CLAUDE.md](CLAUDE.md) | Rules for AI-assisted development |
