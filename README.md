# Chromadb Admin

Admin UI for the Chroma embedding database, built with Next.js

## Upstream and fork status

This directory is a maintained **Aleph Scriptorium fork** of the upstream project [`flanker/chromadb-admin`](https://github.com/flanker/chromadb-admin).

Upstream remains the base UI/admin project. This fork tracks the **VectorMachineSDK** operational needs and documents only the behavior that diverges from upstream.

- **Upstream base**: `flanker/chromadb-admin`
- **Fork role in Scriptorium**: admin/debug UI for Chroma collections used by `VectorMachineSDK`
- **Divergence log**: [`CHANGELOG.md`](./CHANGELOG.md)
- **Scriptorium-focused integration notes**: [`README-SCRIPTORIUM.md`](./README-SCRIPTORIUM.md)

## Why this fork exists

The upstream admin assumes a more generic Chroma setup. In Aleph Scriptorium we needed the admin to work with:

1. **Collections ingested by the notebooks in `VectorMachineSDK/`**
2. **Local semantic text queries** without requiring an external embedding provider URL
3. **`chromadb` v3 runtime/build compatibility** inside a Next.js app

The key constraint is that our collections were ingested with a notebook-controlled embedding pipeline based on:

- `Xenova/all-MiniLM-L6-v2`
- `pooling: 'mean'`
- `normalize: true`
- cache on `VectorMachineSDK/.model-cache`

So the admin has to reproduce that same embedding behavior at query time for semantic search to be trustworthy.

## Divergence from upstream

### 1. Chroma v3 migration

This fork upgrades the admin from `chromadb@^2.0.1` to **`chromadb@^3.4.3`** and adapts the server-side code accordingly.

Main effects:

- client creation now resolves `host` / `port` / `ssl`
- collection access is wired to an explicit embedding function at runtime
- query code is aligned with `queryTexts` / `queryEmbeddings` behavior in Chroma v3

### 2. Local semantic text query path

In upstream-like behavior, the UI required an external **Embedding Model URL** to generate query embeddings.

In this fork:

- `Embedding Model URL` is now an **optional fallback** for external providers
- if the URL is empty, the admin uses a **local embedding function** compatible with the VectorMachine notebooks
- `Test Query` no longer depends on an external provider just to perform semantic search

### 3. Query routing now distinguishes text / vector / ID

The fork introduces an explicit query mode split so that the backend can correctly interpret whether the user is asking for:

- a semantic **text** query
- a raw **vector** query
- a direct **record ID** lookup

This avoids the old fragile behavior where text handling could collapse into ID lookup or comma-based heuristics.

### 4. Notebook-compatible embedding runtime

The local embedding path mirrors the notebooks used in `VectorMachineSDK`:

- model: `Xenova/all-MiniLM-L6-v2`
- normalize: `true`
- pooling: `mean`
- cache dir: `VectorMachineSDK/.model-cache`

This is essential because our collections were ingested with precomputed vectors built from that exact pipeline.

### 5. Next.js build stabilization

To keep `next build` green with the Chroma/Transformers stack, the fork uses:

- server-side dynamic imports for heavy runtime packages
- server component externalization in `next.config.js`

This divergence is operational, not product-facing, but it matters for reproducible builds.

## Operational assumptions in Scriptorium

This fork is currently reliable when these assumptions hold:

- Chroma HTTP server is reachable (typically `http://localhost:8000`)
- collections were ingested with the same local embedding pipeline as the notebooks
- vector space configuration remains compatible with cosine search
- `.model-cache/` is writable on first model download

`VectorMachineSDK/.model-cache` is a **filesystem cache**, not an embedding API URL.

## Validation status

Validated in this fork state:

- `npm run lint` ✅
- `npm run build` ✅
- manual UI validation by the user: **semantic query works correctly** ✅

## Links

![screely-1696786774071](https://github.com/flanker/chromadb-admin/assets/109811/6d4369d4-d10c-49f7-8342-89849f271dbe)

* GitHub Repo: [https://github.com/flanker/chromadb-admin](https://github.com/flanker/chromadb-admin)
* Chroma Official Website [https://docs.trychroma.com](https://docs.trychroma.com)

## Authentication Support

<img width="743" alt="image" src="https://github.com/flanker/chromadb-admin/assets/109811/c15cab9a-db80-4e2f-b732-a3bd5ef557da">

## Run Locally

First, install dependencies:

```bash
npm install
```

Then start the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Then, open [http://localhost:3001](http://localhost:3001) in your browser to see the app.

### Scriptorium note

For the local semantic-query flow introduced by this fork:

1. start the Chroma HTTP server used by `VectorMachineSDK`
2. connect the admin to that Chroma instance
3. leave `Embedding Model URL` empty if you want the **local notebook-compatible embedding path**
4. use `Embedding Model URL` only when you explicitly want an external provider such as LM Studio / Ollama / OpenAI-compatible APIs

## Run with Docker

Run

```bash
docker run -p 3001:3001 fengzhichao/chromadb-admin
```

and visit https://localhost:3001⁠ in the browser.

*NOTE*: Use `http://host.docker.internal:8000` for the connection string if you want to connect to a ChromaDB instance running locally.

## Build and Run with Docker locally

Build the Docker image:

```bash
docker build -t chromadb-admin .
```

Run the Docker container:

```bash
docker run -p 3001:3001 chromadb-admin
```

## Note

This is NOT an official Chroma project.

This project is licensed under the terms of the MIT license.
