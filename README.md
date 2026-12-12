# Chat With Your Documents

A RAG (retrieval-augmented generation) app: upload your own documents and ask questions in plain language. Answers cite the document, version, and page they came from.

- [PRD.md](PRD.md): product requirements, invariants, and feature slices
- [CLAUDE.md](CLAUDE.md): engineering rules the code must follow

## Stack

- **Frontend:** Next.js (App Router), TypeScript, Tailwind CSS (`apps/web/`)
- **Backend:** Express, TypeScript (`apps/api/`)
- **Database:** PostgreSQL 17 with pgvector, run in Docker (`docker-compose.yml`)
- **Monorepo:** npm workspaces (`apps/*`), one root `package-lock.json`

The browser talks only to Next.js. Next.js forwards `/api/*` to the Express server, so the frontend never needs CORS or a second origin.

## Prerequisites

- Node.js 20 or newer
- Docker, with a running daemon. Docker Desktop, or Colima on macOS (`brew install colima docker docker-compose && colima start`).

## Setup

```bash
cp .env.example .env
cp apps/api/.env.example apps/api/.env
npm install
```

`.env` controls the Docker Postgres. `apps/api/.env` tells the API how to reach it. The defaults match each other, so you only need to change them if you want different credentials or port.

## Run

From the repo root:

```bash
npm run dev
```

This starts the Postgres container (waiting until it's healthy), then runs the API and the web app together.

- Web app: http://localhost:3000. The status panel shows whether the API and database are reachable.
- API health: `curl http://localhost:4000/api/health`. Expected: `{"status":"ok","database":"connected"}`.

Stop the app with Ctrl+C. Stop the database with `npm run db:down`. Data persists in the `pgdata` Docker volume.

## Checks

Before finishing a task (per CLAUDE.md):

```bash
npm run typecheck
```

Tests are not added yet. Each feature slice adds the invariant tests listed in the PRD.

## Project layout

```
viralens-docs-chat/
├── CLAUDE.md              Engineering rules for AI and human contributors
├── PRD.md                 Product requirements, invariants, feature slices
├── README.md              This file
├── docker-compose.yml     Postgres 17 + pgvector (host port 5433)
├── .env.example           Compose settings (copy to .env)
├── package.json           Workspace root: npm run dev, typecheck
└── apps/
    ├── api/               Express API (TypeScript)
    │   ├── src/index.ts   GET /api/health
    │   ├── src/db.ts      Postgres pool and connection check
    │   └── .env.example   API settings (copy to .env)
    └── web/               Next.js app (TypeScript, Tailwind CSS)
        ├── next.config.ts       Proxies /api/* to the Express server
        └── src/app/page.tsx     Status page
```

## Feature slices

Each slice is one commit with its invariant tests. Order matters.

- [x] 0. Scaffolding: monorepo, Docker Postgres, Express health check, Next.js shell, one-command dev
- [ ] 1. Auth: sign up, log in, log out, auth middleware (invariant 1)
- [ ] 2. Document storage: upload, per-user file paths, `documents` and `document_versions` tables
- [ ] 3. Ingestion: extraction with page numbers, table-aware chunking, embeddings (invariant 6)
- [ ] 4. Versioning: replace-on-upload in one transaction (invariant 2)
- [ ] 5. Retrieval and grounded answers with citations (invariants 4 and 5)
- [ ] 6. Chat UI with citations and cited passage view
- [ ] 7. Hard delete across file, versions, chunks, and cited chat content (invariant 3)
