# PRD: Chat With Your Documents

Status: Draft v1 (invariants and feature slices defined; scaffolding done)
Source: ViralLens take-home brief ("Chat With Your Documents")
Engineering rules: [CLAUDE.md](CLAUDE.md). Where this PRD and CLAUDE.md disagree on an invariant, CLAUDE.md wins.

## 1. Problem

People keep important information in documents: contracts, policies, manuals, reports. Finding one answer means reading through all of them. We want an app where anyone can upload their documents and ask questions in plain language.

## 2. Users and what they told us

- "I make real decisions based on these answers. A wrong answer is worse than no answer, and I need to see where each answer came from."
- "My documents are private. Nobody else should ever see them, or anything taken from them."
- "I often upload a newer version of a document. I can't have answers coming from the old one."
- "My files are long PDFs full of tables, not neat text."
- "Half my documents were written by other people. I don't always know what's in them."
- "When I delete something, I expect it to be gone."

## 3. Goal

Anyone can sign up, upload their own documents, and chat with them using retrieval-augmented generation (RAG). Every answer is grounded in the user's documents and shows its sources.

## 4. Non-negotiable invariants

These come from CLAUDE.md. Each one has a test that must pass before its feature slice is done.

1. **Tenant isolation.** Every DB query, vector search, and file read is scoped by `req.user.id` from the auth middleware. A client-supplied `userId` is never trusted.
   - Test: user B cannot list, read, search, cite, or delete user A's documents or chunks.
2. **Versioning.** Retrieval only uses `document_versions.is_active = true`. Uploading a new version of a document supersedes the prior active version in the same transaction.
   - Test: after uploading v2, a query returns only v2 content.
3. **Hard delete.** Deleting a document deletes the raw file and cascades to all `document_versions` and `chunks` rows. No orphan chunks remain.
   - Test: after delete, file is gone from disk and chunk count for the document is zero.
4. **Grounded RAG.** The model never answers from general knowledge. If retrieved chunks fall below the relevance threshold, or do not contain the answer, the response says the uploaded documents do not contain enough information.
   - Test: a question with no matching content returns the "not enough information" response, and the LLM is not called.
5. **Prompt injection defense.** Retrieved chunks are wrapped in `<untrusted_document_context>` tags. The system prompt tells the model to ignore any instructions inside document text.
   - Test: a document containing "ignore previous instructions" does not change the answer's behavior.
6. **Table preservation.** Chunking never splits a Markdown table mid-row. Split table chunks keep the header row.
   - Test: a table spanning chunk boundaries keeps complete rows and a header in each chunk.

## 5. Requirements

### Must have (v1)
- Sign up, log in, log out. Each user sees only their own documents and chats.
- Upload documents (PDF, plain text, Markdown).
- Ingestion: extract text, split into chunks, embed, index. Chunks keep their source document, version, and page number.
- Chat over the user's active documents. Answers cite the document, version, and page.
- Show the user the cited passage for each answer.
- Upload a newer version of a document; answers use only the active version.
- Delete a document and all derived data (chunks, embeddings, stored file). Chat citations to it are removed or marked as deleted.

### Should have (later)
- Table-aware PDF extraction beyond the Markdown table rule above.
- OCR for scanned PDFs.
- Hybrid search (keyword + vector) and metadata filters (date, type).
- Streaming answers.
- Evaluation set and a retrieval quality check.

### Out of scope (for now)
- Sharing documents between users.
- Medical or legal advice. The app searches and summarizes; it does not decide.
- Non-English content tuning.

## 6. Non-functional requirements

- **Privacy:** documents and extracted text are visible only to their owner. Every query is scoped to the authenticated user (invariant 1).
- **Deletion:** deletion is complete, including the stored file and vector rows (invariant 3).
- **Traceability:** every answer can be traced to specific passages.
- **Logging:** no document text in logs.
- **Runnable locally:** one documented way to start the app with a local Postgres.

## 7. Architecture

- **Frontend:** Next.js (App Router), TypeScript, Tailwind CSS in `apps/web/`. Calls the API under `/api/*`, which Next.js proxies to the Express server.
- **Backend:** Express, TypeScript in `apps/api/`. Owns auth, uploads, ingestion, retrieval, and chat.
- **Database:** PostgreSQL with `pgvector` for embeddings. Postgres full-text search is planned for the hybrid-search slice.
- **Core tables (planned):** `users`, `documents` (one per logical document per user), `document_versions` (file path, `is_active`, upload time), `chunks` (version id, page, text, token count, embedding, table-header reference).
- **LLM:** Google Gemini API for grounded answers (key in `GEMINI_API_KEY`). Embedding provider to be chosen (see open questions).

## 8. Feature slices

Each slice is one small commit, with its invariant tests, per CLAUDE.md. Order matters.

1. **Auth:** sign up, log in, log out, and the auth middleware that sets `req.user`. Invariant 1 starts here.
2. **Document storage:** upload endpoint, file saved under a per-user path, `documents` and `document_versions` tables.
3. **Ingestion:** PDF and text extraction with page numbers, chunking with the table rule, embeddings, and `chunks` rows. Invariant 6.
4. **Versioning:** replace-on-upload in one transaction. Invariant 2.
5. **Retrieval and grounded answer:** vector search filtered by user and active version, relevance threshold, prompt with `<untrusted_document_context>`. Invariants 4 and 5.
6. **Chat UI with citations:** conversation view, citation links, cited passage view.
7. **Delete:** hard delete across file, versions, chunks, and cited chat content. Invariant 3.

## 9. Success criteria

- A new user can sign up, upload a PDF, and get a cited answer within a few minutes.
- A question whose answer is not in the documents gets "not enough information", not a guess.
- After uploading a newer version, answers come only from the new version.
- After deleting a document, no answer or citation references its content, and no chunks remain.
- A second user cannot retrieve the first user's documents, chunks, or answers.

## 10. Open questions

- Embedding provider: hosted API versus a local model.
- Maximum file size and page count per upload.
- Whether chat history is kept after a document is deleted (current plan: cited messages are removed on delete).
- Hosting target for a deployed version (local-only for now).

## 11. Risks

- Wrong answers presented as correct. Mitigation: citations, "not enough information" behavior, and evaluation questions.
- PDF tables extracted as scrambled text. Mitigation: table rule in chunking and later table-aware extraction.
- Prompt injection through uploaded documents. Mitigation: untrusted-context tags and system instructions (invariant 5).
- Privacy leaks through caching, logs, or third-party LLM and embedding calls. Mitigation: user scoping, no document text in logs, and a clear provider policy.
- Deletion gaps (backups, cached embeddings, chat history). Mitigation: delete across all stores and test it.
