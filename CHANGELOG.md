# Changelog

This changelog tracks the **Aleph Scriptorium fork divergence** of `chromadb-admin`.

It does **not** attempt to reproduce the full upstream release history from `flanker/chromadb-admin`; it only records changes introduced or validated in this fork.

## [2026-04-26] - Scriptorium fork baseline

### Added

- Local semantic query flow based on `collection.query({ queryTexts })` for collections used by `VectorMachineSDK`.
- Local embedding runtime that mirrors the notebooks:
  - model: `Xenova/all-MiniLM-L6-v2`
  - pooling: `mean`
  - normalize: `true`
  - cache dir: `VectorMachineSDK/.model-cache`
- Server helpers for Chroma connection and embedding bootstrap:
  - `src/lib/server/chroma.ts`
  - `src/lib/server/embedding/localDefaultEmbedding.ts`
- Explicit query mode handling (`text` / `vector` / `id`) between UI and API routes.
- Scriptorium-specific documentation:
  - `README-SCRIPTORIUM.md`
  - divergence details in `README.md`

### Changed

- Upgraded the admin from `chromadb@^2.0.1` to `chromadb@^3.4.3`.
- Kept `Embedding Model URL` and `Embedding Model Name` as **optional external-provider fallback**, instead of mandatory fields for all text queries.
- Updated the setup copy so users understand when the local embedding path is used versus when an external provider is required.
- Migrated server-side Chroma access to a v3-compatible host/port/ssl connection helper.
- Added dynamic server imports / Next externalization to keep production builds stable with the Chroma + Transformers stack.

### Fixed

- `queryRecordsText()` no longer treats plain text as a record ID lookup.
- `Test Query` no longer depends on `Embedding Model URL` when the collection should use the local notebook-compatible embedding path.
- Collection rename/recreation flow was adapted to the stricter v3 `createCollection()` typing.

### Assumptions and compatibility

This fork assumes that the collections queried semantically were ingested with the same embedding pipeline used by the notebooks in `VectorMachineSDK`:

- `Xenova/all-MiniLM-L6-v2`
- `pooling: 'mean'`
- `normalize: true`
- cosine-compatible vector space

`VectorMachineSDK/.model-cache` is treated as a **filesystem cache**, never as an embedding API URL.

### Validation

Validated in this fork state:

- `npm run lint` passes
- `npm run build` passes
- manual user validation confirmed that semantic query works correctly in the UI
