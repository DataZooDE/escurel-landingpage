---
title: Embeddings, DuckDB DuckIR & Hybrid Search
description: "Configure Escurel's DuckDB DuckIR vector search, BM25 full-text fusion, RRF, optional BGE reranking, and all 7 embedding providers with cost guards."
---

Escurel indexes workspaces in **DuckDB** using **DuckIR** (`USING DUCKIR_VSS`) for vector search and DuckDB FTS (BM25) for lexical search. Embeddings are optional: Escurel supports 7 providers (6 semantic + `zero` for offline BM25-only), and Solo workspaces initialize with `zero` (`$0`, no network egress).

## Retrieval Pipeline

```text
chunk (structural or LLM contextualisation) → embed → BM25 (FTS) + DuckIR (DUCKIR_VSS) → Reciprocal Rank Fusion (RRF) → optional cross-encoder rerank
```

## Embedding Providers (7)

Escurel ships 7 providers (6 semantic + `zero` for offline BM25-only). The default depends on mode: `escurel init` writes `provider = "zero"` in local `config.toml`, whereas `ESCUREL_MODE=server` defaults `ESCUREL_EMBEDDING_PROVIDER` to `gemini` (falling back to `zero` if no key is present unless `ESCUREL_EMBEDDER_REQUIRED=true`).

| Provider (`ESCUREL_EMBEDDING_PROVIDER`) | Credentials & Endpoint Variables | Cost & Deployment | Retrieval Mode |
|---|---|---|---|
| **`zero`** *(default for `escurel init`)* | None | `$0`, offline, no egress | `fts_only` (BM25) |
| **`gemini`** *(default for `ESCUREL_MODE=server`)* | `ESCUREL_GEMINI_API_KEY`, `GEMINI_API_KEY`, or `ESCUREL_EMBEDDING_GEMINI_API_KEY_FILE` (takes precedence; sent as `x-goog-api-key`) | Hosted API | `hybrid` (DuckIR + BM25) |
| **`openai`** | `ESCUREL_OPENAI_API_KEY`, `OPENAI_API_KEY`, or `ESCUREL_EMBEDDING_OPENAI_API_KEY_FILE` | Hosted API | `hybrid` (DuckIR + BM25) |
| **`openrouter`** | `ESCUREL_OPENROUTER_API_KEY`, `OPENROUTER_API_KEY`, or `ESCUREL_EMBEDDING_OPENAI_API_KEY_FILE` | Hosted API | `hybrid` (DuckIR + BM25) |
| **`alibaba`** | `ESCUREL_EMBEDDING_OPENAI_API_KEY_FILE` (batch default `10`) | Hosted DashScope API | `hybrid` (DuckIR + BM25) |
| **`openai-compatible`** | `ESCUREL_EMBEDDING_OPENAI_API_KEY_FILE` + `ESCUREL_EMBEDDING_OPENAI_BASE_URL` (HTTPS, or HTTP on literal loopback) | Custom / self-hosted (e.g. vLLM, Ollama, TEI) | `hybrid` (DuckIR + BM25) |
| **`embeddinggemma`** | None (requires `--features embeddinggemma` build + local model files) | `$0`, air-gapped local BERT | `hybrid` (DuckIR + BM25) |

Set `ESCUREL_EMBEDDING_MODEL` to override the provider default (for example `text-embedding-3-small`, `openai/text-embedding-3-small`, `text-embedding-v4`, or `BAAI/bge-base-en-v1.5`) and `ESCUREL_EMBEDDING_DIM` (default `768`) if your model expects a different vector width.

Enable a hosted provider when initializing a Solo workspace:

```sh
export GEMINI_API_KEY="..."
escurel init --pack personal-kb --provider gemini
escurel up
```

To switch providers later, use `escurel embedding set` and restart the daemon:

```sh
escurel embedding set --provider gemini --api-key-file <path>
escurel down && escurel up
```

The key file must live in OS app data, never inside `~/Escurel/`. You can also edit `[embedding]` in your OS `config.toml` directly, or use **Search & Models** in [Escurel Desktop](/guides/desktop-ui/#search--models-offline-bm25-vs-hybrid-semantic-search).

## FTS-Only Fallback & `/readyz` Visibility

When configured with `zero`—or when a hosted provider's API key is missing from the daemon environment—Escurel degrades explicitly to lexical search rather than crashing or reporting false hybrid status:

- Vector indexing is skipped (`ESCUREL_INDEX_VECTOR=duckir` loads DuckIR only when semantic embeddings are active; setting `ESCUREL_INDEX_VECTOR=none` forces FTS-only explicitly).
- `GET /readyz` (and `/w/<name>/readyz`) reports exact retrieval state:
  - `components.embedding_provider`: active provider name (`"zero"`, `"gemini"`, `"openai"`, …)
  - `components.retrieval_mode`: `"fts_only"` or `"hybrid"`
  - `components.semantic_search`: `false` or `true`
  - `notices`: includes `"semantic_search_disabled"` whenever running in `fts_only` mode
- `escurel doctor --format table` and `escurel ui` surface the same fields.

### When a hosted key fails on local boot

In `ESCUREL_MODE=local`, the daemon probes a hosted provider before indexing. If the key is rejected or the provider is unreachable, the daemon still starts, serves BM25 results as `fts_only`, and explains itself in `components.embedding_diagnostic` on `/readyz`:

```json
{ "code": "embedding_auth_failed", "provider": "openai", "http_status": 401 }
```

`code` is `embedding_auth_failed` or `embedding_unavailable` and also appears in `notices`. The diagnostic never contains the key or the provider's response body. Fix the key and restart to return to `hybrid`.

:::note[Fail-closed production servers]
In server deployments where falling back to FTS-only search is unacceptable, set `ESCUREL_EMBEDDER_REQUIRED=true` so `escurel-server` aborts boot if the configured embedding provider fails to initialize.
:::

## DuckDB + DuckIR (`DUCKIR_VSS`)

Escurel uses **DuckIR** (`DUCKIR_VSS`) on DuckDB rather than DuckDB's legacy experimental `vss` HNSW extension (see [Install Escurel](/start/install/) for bundled version compatibility):

- **Transactional persistence:** Survives delete+insert page updates and unclean restarts without index corruption or mandatory boot-time re-embedding.
- **Predicate pushdown:** Applies tenant, skill, and pre-retrieval ACL filters inside DuckDB before ranking candidates.
- **Offline extension loading:** Pre-installed DuckIR extensions load from disk without network fetches at boot (`ESCUREL_INDEX_EXTENSIONS` supports explicit paths).
- **Vector index setting:** `ESCUREL_INDEX_VECTOR=duckir` (default) or `none`. The deprecated `ESCUREL_INDEX_HNSW` variable logs a boot warning if set.

## Second-Stage Cross-Encoder Reranking

After Reciprocal Rank Fusion merges BM25 and DuckIR hits, Escurel can run an optional cross-encoder reranker controlled by `ESCUREL_RETRIEVAL_RERANK`:

- **Values & default:** `off` or `bge`. Defaults to `bge` when the binary is compiled with `--features rerank`, and `off` otherwise.
- **Tuning knobs:** Uses `BAAI/bge-reranker-v2-m3` (`ESCUREL_RETRIEVAL_RERANK_MODEL`) on `ESCUREL_RETRIEVAL_RERANK_DEVICE` (default `cpu`) to re-score up to `ESCUREL_RETRIEVAL_RERANK_CANDIDATES` (default `100`) first-stage candidates.
- **Matryoshka two-pass option:** For large corpora, `ESCUREL_RETRIEVAL_TWO_PASS=true` adds a coarse prefix pass (`ESCUREL_RETRIEVAL_COARSE_DIM=128`, `ESCUREL_RETRIEVAL_COARSE_CANDIDATES=500`) ahead of full-dimension scoring.

## Re-Embed Cost Guard (`--confirm-reembed`)

Changing embedding providers or models requires re-embedding existing chunks. To prevent unexpected API spend on large workspaces:

- Local mode compares the configured provider and model against stored index metadata.
- When the change exceeds `reembed_confirm_threshold` (in `config.toml`), `escurel up` halts and prints the exact chunk count that will be re-embedded.
- Confirm explicitly to proceed:

```sh
escurel up --confirm-reembed
```

## Searching from CLI and MCP

```sh
# Hybrid or BM25 search from the CLI
escurel search "renewal pricing" --k 5 --format table

# Filter to one Escurel skill or page kind
escurel search "duckir" --skill decision --page-kind instance --k 5
```

Over MCP, `search` accepts either a single `q` string or `queries` (2–8 query variants merged via RRF).

## Next Steps

- Ingest PDFs, Office files, and Markdown trees: [Document Ingestion](/guides/document-ingestion/)
- Inspect every retrieval and embedding variable: [Environment Variables & config.toml](/reference/env/)
