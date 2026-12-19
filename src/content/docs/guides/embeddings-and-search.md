---
title: Embeddings, DuckDB DuckIR & Hybrid Search
description: Combine DuckDB 2.0.1, DuckIR vector search, and BM25 full-text fusion. Run $0 offline FTS-only or enable Gemini, OpenAI, and OpenRouter with cost guards.
---

Escurel runs on **DuckDB 2.0.1** with **DuckIR** (`USING DUCKIR_VSS`) for vector search and DuckDB **FTS** (BM25) for full-text search, fused with Reciprocal Rank Fusion (RRF). Semantic embeddings are completely optional: out of the box, Escurel runs at **`$0` with zero network egress** in clean FTS-only mode.

## Embedding provider presets

| Provider | `--provider` / `ESCUREL_EMBEDDING_PROVIDER` | API key env var(s) | Cost & privacy | Retrieval mode |
|---|---|---|---|---|
| **Zero (default)** | `zero` | None | `$0`, 100% offline | `fts_only` (BM25) |
| **Google Gemini** | `gemini` | `ESCUREL_GEMINI_API_KEY` or `GEMINI_API_KEY` | Hosted API (`x-goog-api-key` header) | `hybrid` (DuckIR + BM25) |
| **OpenAI** | `openai` | `ESCUREL_OPENAI_API_KEY` or `OPENAI_API_KEY` | Hosted API | `hybrid` (DuckIR + BM25) |
| **OpenRouter** | `openrouter` | `ESCUREL_OPENROUTER_API_KEY` or `OPENROUTER_API_KEY` | Hosted API | `hybrid` (DuckIR + BM25) |
| **Local BERT (`embeddinggemma`)** | `embeddinggemma` | None (requires `--features embeddinggemma` build + local model) | `$0`, air-gapped | `hybrid` (DuckIR + BM25) |

Enable a hosted provider when initializing a workspace:

```sh
export GEMINI_API_KEY="..."
escurel init --pack personal-kb --provider gemini
escurel up
```

To change providers later, edit `[embedding]` in your OS `config.toml` and restart (`escurel down && escurel up`). Make sure the API key environment variable is exported in the environment where `escurel up` runs.

## Clean FTS-only fallback & `/readyz` visibility

If you configure `zero` — or select a hosted provider without its API key present in the daemon's environment — Escurel does **not** crash or silently pretend semantic search is active:

- Vector indexing is skipped cleanly (`ESCUREL_INDEX_VECTOR=duckir` loads DuckIR only when semantic embeddings are active; setting `ESCUREL_INDEX_VECTOR=none` also forces FTS-only).
- `GET /readyz` (and `/w/<name>/readyz`) reports the live retrieval state:
  - `components.embedding_provider`: `"zero"`, `"gemini"`, `"openai"`, `"openrouter"`, …
  - `components.retrieval_mode`: `"fts_only"` or `"hybrid"`
  - `components.semantic_search`: `false` or `true`
  - `notices`: includes `"semantic_search_disabled"` when running in `fts_only` mode.
- `escurel doctor --format table` and `escurel ui` display the same live retrieval mode directly.

:::note[Fail-closed production servers]
In server deployments where silent fallback to FTS-only search is undesirable, set `ESCUREL_EMBEDDER_REQUIRED=1` so `escurel-server` refuses to boot if semantic embeddings are unavailable.
:::

## DuckDB 2.0.1 + DuckIR (`DUCKIR_VSS`)

Escurel uses **DuckIR** (`DUCKIR_VSS`) on **DuckDB 2.0.1** instead of DuckDB's legacy experimental `vss` HNSW extension:

- **Transactional persistence:** Survives delete+insert page updates and clean or unclean restarts without index corruption or forced boot-time re-embeds.
- **Predicate pushdown:** Respects tenant, skill, and ACL filters natively before ranking hits.
- **Offline-safe loading:** Pre-installed DuckIR extensions load offline without attempting network fetches during startup.
- **Configuration:** `ESCUREL_INDEX_VECTOR=duckir` (default) or `none`. The legacy `ESCUREL_INDEX_HNSW` knob is deprecated and logs a boot warning if set.

## Re-embed cost guard (`--confirm-reembed`)

Switching embedding providers or models requires re-embedding existing text blocks in the corpus. To prevent unexpected API bills on large knowledge bases:

- Local mode compares the configured provider and model against the workspace's stored index metadata.
- If the change would re-embed more blocks than `reembed_confirm_threshold` (configured in `config.toml`), `escurel up` pauses and reports the exact block count to re-embed.
- Once you are ready to proceed, confirm explicitly:

```sh
escurel up --confirm-reembed
```

## Searching from CLI and MCP

```sh
# Hybrid or BM25 search from the CLI
escurel search "renewal pricing" --k 5 --format table

# Restrict to one skill or page kind
escurel search "duckir" --skill decision --page-kind instance --k 5
```

Over MCP, the `search` tool accepts either a single `q` string or `queries` (2–8 query variants fused by RRF).

## Next steps

- Ingest PDFs, Office documents, and Markdown trees: [Document ingestion](/guides/document-ingestion/)
- Browse all `ESCUREL_*` configuration variables: [Environment & config](/reference/env/)
