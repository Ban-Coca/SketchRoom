# Sketchroom

Sketchroom is a real-time collaborative whiteboard. Several people draw, write, and place sticky notes on the same board and see each other's cursors. "Sketchroom" is a working title.

The hard problem it tackles is keeping every person's board identical when several people edit at the same time.

## Status

Work in progress, built in four phases.

- [ ] Phase 1: local board (canvas, shapes, undo and redo, IndexedDB saving)
- [ ] Phase 2: real-time sync, live cursors, and presence
- [ ] Phase 3: accounts, board sharing, and roles
- [ ] Phase 4: polish (PNG export, templates, dark mode)

**Done when:** two browsers on two machines edit the same board, see each other's cursors, and the board survives a refresh and a server restart.

## Tech stack

| Part | Tools |
| --- | --- |
| Web app | React, TypeScript, Vite, Tailwind, Konva (react-konva) |
| Sync server | Node.js with y-websocket (Yjs) |
| API | Spring Boot (Java 17+), Spring Security, JWT |
| Database | PostgreSQL |
| Tests | Vitest, JUnit, Playwright |

Everything is free and open source, and runs locally.

## Repository layout

```
sketchroom/
  web/    React app (the canvas and UI)
  api/    Spring Boot API (accounts, boards, members, share links)
  sync/   Yjs sync server (live document and cursor relay)
```

`web` contains the whiteboard UI, and `sync` runs the Yjs WebSocket server. `api` remains a placeholder.

## Getting started

Requirements: Node.js 20 or later and Docker Compose.

```bash
cp .env.example .env
docker compose up -d postgres

cd web
npm install
npm run dev
```

Then open the URL that Vite prints, usually http://localhost:5173.

The PostgreSQL service listens on port 5432 and persists data in a Docker volume.

The sync service writes structured JSON logs at `info` level by default. Set `LOG_LEVEL=debug` to include detailed update and persistence tracing; supported levels are `debug`, `info`, `warn`, and `error`.

## Out of scope for v1

Voice or video, a mobile app, boards with thousands of shapes, and AI features.
