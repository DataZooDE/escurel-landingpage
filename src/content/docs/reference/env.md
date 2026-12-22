---
title: Environment Variables & config.toml
description: "Configure Escurel via OS-local config.toml or ESCUREL_* env overrides for embedding providers, DuckIR indexing, workspaces, OIDC auth, and server mode."
---

Escurel reads one optional TOML configuration file (named by `ESCUREL_CONFIG` or `escurel-server --config` in server mode, or the OS-local `config.toml` in local mode) and allows any field to be overridden with an `ESCUREL_<UPPER_SNAKE>` environment variable (for example, `[server] data_dir` maps to `ESCUREL_SERVER_DATA_DIR`).

Run `escurel-server --print-config-keys` against your installed binary to inspect the authoritative key list for your exact build.

**Jump by area:** [Config layout](#config-layout) · [Mode & lifecycle](#mode-server--lifecycle) · [Embeddings](#embedding-providers) · [Vector & search](#vector-index-search--retrieval) · [Auth & ACLs](#authentication-rbac--acls) · [Storage & DuckLake](#storage-mirror--ducklake) · [Egress & SQL](#egress-secrets--sql-sources) · [Observability](#observability--cli)

## Config Layout

For default OS-local `config.toml` and app-data paths across macOS, Linux, and Windows, see [Solo Local Mode (ESCUREL_MODE=local)](/deploy/local-mode/).

A minimal multi-workspace `config.toml` for Solo local mode (additional sections such as `[storage]`, `[retrieval]`, and `[observability]` are preserved when `escurel` updates the file):

```toml
[server]
mode = "local"
listen_http = "127.0.0.1:8080"
default_workspace = "personal"
# allow_non_loopback = false

[embedding]
provider = "zero"                  # zero | gemini | openai | openrouter | alibaba | openai-compatible | embeddinggemma
# model = "gemini-embedding-001"
# reembed_confirm_threshold = 100

[auth]
# local_token_file = "/path/to/token"

[workspaces.personal]
pack = "personal-kb"

[workspaces.work]
pack = "personal-kb"

[workspaces.work.sync]
kind = "local_folder"              # local_folder | onedrive | gdrive
path = "~/OneDrive/Escurel/work"
```

## Mode, Server & Lifecycle

| Variable | Default | Meaning |
|---|---|---|
| `ESCUREL_CONFIG` | — | Path to TOML base file; env vars override TOML keys |
| `ESCUREL_MODE` | `server` | `server` (Organisation self-hosted: `/data`, `0.0.0.0:8080`, JSON logs, refuses `peer`) or `local` (Solo local mode: OS-local paths, `127.0.0.1:8080`, pretty logs, `/w/<name>/*`, `server.lock`) |
| `ESCUREL_LOG_FORMAT` | `auto` | `auto` (`json` in server mode, `pretty` in local mode), `pretty`, or `json` |
| `ESCUREL_LOCAL_TOKEN_FILE` | `<data_dir>/token` | Path to `0600` local bearer token file (`local` mode only; refused in `server` mode) |
| `ESCUREL_SERVER_DATA_DIR` | `/data` | Host-volume root for DuckDB, FsStore, and tenants |
| `ESCUREL_SERVER_LISTEN_HTTP` | `0.0.0.0:8080` | HTTP listener for MCP, REST, and WebSocket (`127.0.0.1:8080` in `local` mode) |
| `ESCUREL_TENANT` | `default` | Single-tenant indexer's tenant ID |
| `ESCUREL_SEED_DIR` | — | Markdown corpus seeded idempotently at boot |
| `ESCUREL_REBUILD_INDEX_ON_BOOT` | `if-missing` | `if-missing` (reuse existing DuckDB) or `always` (drop and rebuild; re-embeds corpus) |
| `ESCUREL_SHUTDOWN_DRAIN_SECS` | `25` | Graceful SIGTERM / `/shutdown` request drain timeout |
| `ESCUREL_MCP_TOOL_PROFILE` | `full` | Server-side MCP profile ceiling (`full` \| `agent` \| `knowledge` \| `personal`) and default for bare HTTP `POST /mcp` requests without `?profile=` or `X-Escurel-Profile`. Per-request selectors can only narrow this ceiling; `escurel mcp` (stdio), `escurel connect`, and the Claude/Codex plugins request `?profile=personal` (`10` tools, `< 8 KB`) by default. |
| `ESCUREL_MCP_MAX_BODY_BYTES` | `16777216` | Max `POST /mcp` request body size (16 MiB; larger returns `413`) |
| `ESCUREL_INGEST_MAX_BODY_BYTES` | `16777216` | Max `POST /ingest/upload` base64 JSON body size (16 MiB) |
| `ESCUREL_CURSOR_KEY` | random per process | List-cursor signing key (≥ 32 bytes; set identically across replicas) |

## Embedding Providers

| Variable | Default | Meaning |
|---|---|---|
| `ESCUREL_EMBEDDING_PROVIDER` | `gemini` *(server)* / `zero` *(init)* | `zero`, `gemini`, `openai`, `openrouter`, `alibaba`, `openai-compatible`, or `embeddinggemma` (requires `--features embeddinggemma` build) |
| `ESCUREL_EMBEDDING_MODEL` | provider default | e.g. `text-embedding-3-small`, `openai/text-embedding-3-small`, `text-embedding-v4`, `BAAI/bge-base-en-v1.5` |
| `ESCUREL_EMBEDDING_DIM` | `768` | Vector dimension (passed as `dimensions` unless disabled) |
| `ESCUREL_EMBEDDER_REQUIRED` | `false` | If `true`, abort boot when a real embedder fails to load instead of falling back to zero-vector FTS-only |
| `ESCUREL_GEMINI_API_KEY` | — | Gemini key (also reads `GEMINI_API_KEY`; unset falls back to `zero`) |
| `ESCUREL_OPENAI_API_KEY` | — | OpenAI key (also reads `OPENAI_API_KEY`) |
| `ESCUREL_OPENROUTER_API_KEY` | — | OpenRouter key (also reads `OPENROUTER_API_KEY`) |
| `ESCUREL_EMBEDDING_GEMINI_API_KEY_FILE` | — | File holding the Gemini key; takes precedence over `ESCUREL_GEMINI_API_KEY` / `GEMINI_API_KEY` and must live outside synced folders |
| `ESCUREL_EMBEDDING_OPENAI_API_KEY_FILE` | — | Secret file taking precedence over env keys; required for `alibaba` / `openai-compatible` |
| `ESCUREL_EMBEDDING_OPENAI_BASE_URL` | provider default | Base `.../v1` URL (HTTPS, or plain HTTP only to literal loopback) |
| `ESCUREL_EMBEDDING_OPENAI_BATCH` | `16` (`10` Alibaba) | Texts per `/embeddings` request |
| `ESCUREL_EMBEDDING_OPENAI_SEND_DIMENSIONS` | `true` | Send `dimensions` field on `/embeddings` requests |

## Vector Index, Search & Retrieval

| Variable | Default | Meaning |
|---|---|---|
| `ESCUREL_INDEX_VECTOR` | `duckir` | Vector index backend: `duckir` (`DUCKIR_VSS`, transactional persistence + predicate pushdown) or `none` |
| `ESCUREL_INDEX_HNSW` | `false` | Deprecated (`vss` HNSW replaced by DuckIR; logs deprecation warning if set) |
| `ESCUREL_INDEX_EXTENSIONS` | — | Comma-separated absolute paths of pre-built `.duckdb_extension` files to `LOAD` |
| `ESCUREL_FTS_REFRESH_SECS` | `30` (`2` in `local`) | BM25 rebuild interval when pages changed (`0` = boot/rebuild only) |
| `ESCUREL_QUERY_TIMEOUT_MS` | library default | Per-query wall-clock bound (`0` disables) |
| `ESCUREL_SEARCH_MIN_SIMILARITY` | none | Minimum cosine similarity floor for vector hits (never affects BM25) |
| `ESCUREL_RETRIEVAL_TWO_PASS` | `false` | Enable Matryoshka two-pass coarse/fine vector search |
| `ESCUREL_RETRIEVAL_COARSE_DIM` | `128` | Matryoshka prefix dimension for coarse pass |
| `ESCUREL_RETRIEVAL_COARSE_CANDIDATES` | `500` | Coarse candidates passed to fine stage |
| `ESCUREL_RETRIEVAL_RERANK` | `bge` *(with `rerank` feature)* / `off` | Second-stage cross-encoder (`off` \| `bge`) |
| `ESCUREL_RETRIEVAL_RERANK_CANDIDATES` | `100` | Number of first-stage candidates scored by the reranker |
| `ESCUREL_RETRIEVAL_RERANK_MODEL` | `BAAI/bge-reranker-v2-m3` | Cross-encoder reranker model ID |
| `ESCUREL_RETRIEVAL_RERANK_DEVICE` | `cpu` | Reranker compute device |
| `ESCUREL_INGEST_CONTEXTUALIZE` | `structural` | Chunk contextualisation: `structural`, `off`, or `llm` (`ESCUREL_CONTEXTUALIZE_LLM_ENDPOINT` / `_API_KEY`) |

## Authentication, RBAC & ACLs

| Variable | Default | Meaning |
|---|---|---|
| `ESCUREL_AUTH_OIDC_ISSUER` | — | Primary OIDC issuer; unset = unauthenticated dev mode (`unauthenticated_exposed` if non-loopback) |
| `ESCUREL_AUTH_OIDC_AUDIENCE` | `escurel` | Expected JWT audience |
| `ESCUREL_AUTH_TENANT_CLAIM` | `tenant` | JWT claim holding tenant ID |
| `ESCUREL_AUTH_ADMIN_ROLE_CLAIM` | `roles` | JWT claim holding roles (`ESCUREL_AUTH_GROUPS_CLAIM` also defaults to `roles`) |
| `ESCUREL_AUTH_ADMIN_ROLE_VALUE` | `escurel:admin` | Role granting admin tools (also `ESCUREL_AUTH_OPERATOR_ROLE_VALUE`, `_RUNNER_ROLE_VALUE`, `_BRIDGE_ROLE_VALUE`) |
| `ESCUREL_AUTH_OIDC_ISSUER_2` .. `_N` | — | Additional trusted issuers (contiguous numbering; optional `ESCUREL_AUTH_JWKS_URI_<N>`) |
| `ESCUREL_AUTH_SIGNING_KEY` | — | RSA PEM key used to mint `agent`, `run`, and `bridge` turn tokens |
| `ESCUREL_WRITE_ACL` | `enforce` | Write ACL mode: `enforce` \| `log` \| `off` |
| `ESCUREL_EVENT_ACL` | `off` | Per-event ACL mode: `off` \| `log` \| `enforce` |
| `ESCUREL_SKILL_ADMIN_GROUPS` | admin only | Comma-separated groups permitted to modify `kind: skill` pages |
| `ESCUREL_AUTH_ROLE_TOOLS` | — | Tool allow-list per service role (`role=tool,tool;role=tool`) |
| `ESCUREL_AUTH_ROLE_REQUIRES_RUN` | — | Service roles whose `create_draft` calls require a signed run token |
| `ESCUREL_AUTONOMY_LINT` | `off` | Write-time lint for skill `autonomy:` field: `off` \| `log` \| `enforce` |

## Storage, Mirror & DuckLake

| Variable | Default | Meaning |
|---|---|---|
| `ESCUREL_STORAGE_BACKEND` | `fs` | Lane store backend: `fs`, `s3`, `gcs`, or `duckvfs` |
| `ESCUREL_STORAGE_S3_*` | — | `BUCKET`, `ENDPOINT`, `PREFIX`, `REGION` (`us-east-1`), `ACCESS_KEY_ID`, `SECRET_ACCESS_KEY` |
| `ESCUREL_STORAGE_GCS_*` | — | `BUCKET`, `PREFIX`, `CREDENTIALS_PATH` (unset = ADC) |
| `ESCUREL_STORAGE_DUCKVFS_*` | — | `ROOT` (`gdrive://` / `sharepoint://`), `EXTENSION_REPO`, Drive/SharePoint credentials, retry knobs |
| `ESCUREL_MIRROR_MODE` | `four-eyes` | `four-eyes` (server default) or `peer` (`local` mode only; refused in server mode) |
| `ESCUREL_MIRROR_REMOTE` | — | Enterprise remote mirror: `graph`, `drive`, or `fake` (pairs with `ESCUREL_MIRROR_KINDS`, `ESCUREL_MIRROR_SYNC_SECS`, `ESCUREL_MIRROR_SETTLE_SECS`) |
| `ESCUREL_INDEX_BACKEND` | `single-file` | `single-file` or `ducklake` |
| `ESCUREL_ROLE` | `writer` | `writer` or `reader` (`reader` requires `ducklake`) |
| `ESCUREL_DUCKLAKE_CATALOG_DSN` | — | Postgres DSN or DuckDB catalog path for DuckLake |
| `ESCUREL_DUCKLAKE_DATA_PATH` | — | `s3://`, `gs://`, `gdrive://`, or local path for DuckLake Parquet |
| `ESCUREL_CHAT_BACKEND` / `ESCUREL_EVENTS_BACKEND` | `postgres` | `postgres` or `ducklake` when running lake-backed |
| `ESCUREL_CRDT_PG_DSN` | catalog DSN | Separate Postgres DSN for `crdt_ops` / `crdt_snapshots` |
| `ESCUREL_SNAPSHOT_REFRESH_SECS` / `_KEEP` | `30` / `5` | Reader poll interval and retained snapshot count |

## Egress, Secrets & SQL Sources

| Variable | Default | Meaning |
|---|---|---|
| `ESCUREL_EGRESS_ALLOW_LOOPBACK` | `false` | Dev/tests only — never enable in production (widens SSRF guard) |
| `ESCUREL_EGRESS_TIMEOUT_MS` | `10000` | Per-call outbound timeout (clamped to `30000`) |
| `ESCUREL_EGRESS_MAX_RESPONSE_BYTES` | `4194304` | Max response body bytes (4 MiB) |
| `ESCUREL_EGRESS_MAX_CONCURRENCY` / `_RATE_PER_SEC` | `8` / `50` | Per-endpoint concurrency and rate limits |
| `ESCUREL_SECRET_<TENANT>__<NAME>` | — | Tenant-scoped credential referenced as `gsm:<name>` or `env:...` |
| `ESCUREL_SECRET_ENV_ALLOW` | — | Extra env vars allowed via `env:` (`tenant:NAME` or bare `NAME`) |
| `ESCUREL_SECRET_FILE_DIRS` | `/run/secrets` | Allowed base directories for `file:` secrets (scoped under `<dir>/<tenant>/`) |
| `ESCUREL_SQL_FILE_DIRS` | — | Allowed dirs for `sqlite`, `json_dir`, and `parquet_dir` (unset refuses file sources) |
| `ESCUREL_SQL_OBJECT_PREFIXES` | — | Allowed `s3://` / `gs://` prefixes for `json_dir` / `parquet_dir` |
| `ESCUREL_SQL_CONNECT_TIMEOUT_SECS` | `5` | Postgres libpq connect timeout |
| `ESCUREL_ROWS_QUERY_TIMEOUT_SECS` | `30` | Timeout per `instances: rows` query |

## Observability & CLI

| Variable | Default | Meaning |
|---|---|---|
| `ESCUREL_OBSERVABILITY_METRICS_LISTEN` | `0.0.0.0:9090` | Dedicated Prometheus `/metrics` listener (empty disables; off in `local` mode) |
| `ESCUREL_OBSERVABILITY_OTLP_ENDPOINT` | — | OTLP trace collector endpoint (deprecated alias: `ESCUREL_OTLP_ENDPOINT`) |
| `ESCUREL_SERVER` / `ESCUREL_TOKEN` | `http://127.0.0.1:8080` / — | Default server URL and bearer token for the `escurel` CLI |
| `ESCUREL_WORKSPACE` | — | Default target workspace name for the `escurel` CLI |
| `ESCUREL_SERVER_BIN` | — | Explicit path to `escurel-server` used by `up`, `doctor`, and `mcp --autostart` |
| `ESCUREL_WORKSPACE_ROOT` | `~/Escurel` | Root folder for local workspaces (`<root>/<workspace>`; `%USERPROFILE%\Escurel` on Windows) |
| `ESCUREL_DEFAULT_SYNC_DIR` | — | Set to `0` to skip creating the default visible workspace folder when no `--sync-dir` is given |
| `ESCUREL_DESKTOP_BIN` | — | Explicit path to the `escurel-desktop` binary that `escurel mcp` may open |
| `ESCUREL_NO_TRAY` | — | Set to `1` to stop `escurel mcp` from opening Escurel Desktop |
| `ESCUREL_RUNNER_BIN` | — | Explicit path to `escurel-runner` used by `escurel runner up` (`--runner-bin`) |
| `ESCUREL_ECHO_HARNESS_BIN` | — | Explicit path to the built-in `escurel-echo-harness` found by `escurel runner detect` |

## Next Steps

- Inspect OS-local directory layouts in [Solo Local Mode (ESCUREL_MODE=local)](/deploy/local-mode/).
- Review runner (`ESCUREL_RUNNER_HARNESS`) and Teams bridge configuration in [SQL, SAP (ERPL), Runner & Teams Bridge](/deploy/integrations/).
- Diagnose `/readyz` notices and startup issues in [FAQ & Troubleshooting](/reference/faq/).
