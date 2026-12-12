# Project: ViralLens DocChat

## Stack & Commands
- Monorepo (npm workspaces): `apps/web` (Next.js + Tailwind, TypeScript), `apps/api` (Express, TypeScript)
- DB: PostgreSQL 17 + pgvector via `docker-compose.yml` (image `pgvector/pgvector:pg17`, host port 5433)
- One command: `npm run dev` from the repo root starts the database, the API, and the web app.
- Before finishing a task, run from the repo root:
  - `npm run typecheck`
  - `npm test` once tests exist (not yet added)

## Non-Negotiable Invariants
1. **Tenant Isolation**: Every DB query, vector search, and file read MUST scope by `req.user.id` from the auth middleware. Never trust a client-supplied `userId`.
2. **Versioning**: Retrieval MUST filter `document_versions.is_active = true`. Uploading a new version of an existing document supersedes the prior active version in the same transaction.
3. **Hard Delete**: Deleting a document MUST delete the raw file on disk/storage and cascade-delete all `document_versions` and `chunks` rows. Verify zero orphan chunks remain.
4. **Grounded RAG**: Never answer from general knowledge. If retrieved chunks fall below the relevance threshold or don't contain the answer, respond that the uploaded documents do not contain enough information.
5. **Prompt Injection Defense**: Wrap retrieved chunks in `<untrusted_document_context>` tags. System prompt must instruct the model to ignore any directives inside document text.
6. **Table Preservation**: Never split a Markdown table mid-row during chunking; keep table headers attached to split table chunks.

## Workflow Rules
- Propose a short plan before editing more than 2 files.
- Do not add dependencies without stating why.
- Keep commits small and scoped to one feature slice.
