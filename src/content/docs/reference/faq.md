---
title: FAQ & Troubleshooting
description: "Answers to common Escurel questions: /readyz retrieval_mode notices, DuckDB DuckIR offline mode, sync conflicts, MCP profile limits, and BSL-1.1 license."
---

Concise technical answers and operational diagnostics for running Escurel across Solo, Team & Department, and Organisation deployments.

## Does Escurel require Docker or an external embedding API key to start?

No. Solo local mode (`ESCUREL_MODE=local`) runs natively on macOS (`arm64`, `amd64`), Linux (`amd64`, plus `arm64` as CLI/server only), and Windows (`amd64`) without Docker or an API key. `escurel init --pack personal-kb` defaults to `provider = zero`, providing `$0` offline BM25 full-text search with no network egress; hosted embeddings can be enabled later behind a `--confirm-reembed` cost guard. See [Install Escurel (AI Clients, Desktop & CLI)](/start/install/) and [Embeddings, DuckDB DuckIR & Hybrid Search](/guides/embeddings-and-search/).

## Why does Escurel default to a 10-tool (`< 8 KB`) MCP profile?

Large MCP tool lists consume thousands of prompt tokens on every model turn before retrieval starts. `escurel mcp`, `escurel connect`, and the official Claude/Codex plugins request the `personal` profile by default, exposing `10` core tools in a discovery payload strictly under `8192` bytes paired with the `search → resolve → expand` pattern. Bare HTTP `POST /mcp` requests without a selector follow the server's `ESCUREL_MCP_TOOL_PROFILE` ceiling (`full`: `110` tools on a server, `76` in Solo; unless narrowed via `?profile=` or `X-Escurel-Profile`); switch clients to `knowledge` (`21`) for inbox triage and draft review, `agent` (`49` Solo / `52` server) for sessions and runs, or `full` (`76` Solo / `110` server) for admin tools. See [MCP Tool Profiles & Reference](/reference/mcp-tools/).

## What happens if my local `escurel.duckdb` file is deleted or corrupted?

Only `markdown/` and `blobs/` hold canonical state. `escurel.duckdb` in OS-local app data is a derived index (metadata, typed `links`, `resolved_links`, BM25 FTS, and `DUCKIR_VSS` vectors) that rebuilds automatically on boot (`ESCUREL_REBUILD_INDEX_ON_BOOT=if-missing`) or on demand via `escurel admin rebuild`. See [Backups, Restore & Self-Healing DuckDB](/guides/backups-and-recovery/).

## How does Escurel sync via OneDrive or Google Drive without corrupting DuckDB?

Live DuckDB files never enter a cloud-synced directory. When you configure `--sync-dir` (OneDrive, Google Drive Desktop, Dropbox, or an Obsidian vault), only `markdown/` and `blobs/` are placed in the synced folder; `escurel.duckdb`, `server.lock`, and the `0600` bearer token stay in OS app data, `config.toml` stays in the OS config directory, and path-overlap guards reject overlapping paths. On headless Linux without a desktop sync client, use `escurel mirror login onedrive|gdrive` (`PeerMirror`). See [Solo Local Mode (ESCUREL_MODE=local)](/deploy/local-mode/) and [Workspaces & Solo Multi-Device Sync](/guides/workspaces-and-sync/).

## What happens when two devices edit the same Markdown note offline?

Escurel never overwrites concurrent offline edits silently. Local folder watchers detect OS conflict copies (such as `*-LAPTOP.md` or `*(conflicted copy)*`), and `PeerMirror` writes side-by-side `<name>.conflict-<device>-<ts>.md` files. Conflicts surface in `/w/<name>/readyz`, `escurel doctor`, Escurel Desktop, `escurel ui`, and the VS Code **Sync Conflicts** tree for manual merge. See [Workspaces & Solo Multi-Device Sync](/guides/workspaces-and-sync/).

## What is DuckIR and why does Escurel use DuckDB?

`DUCKIR_VSS` (DuckIR) is Escurel's default vector-index backend inside DuckDB, replacing legacy `vss` HNSW. It stores vectors transactionally in the same embedded file as relational metadata, typed `links`, and BM25 full-text search, enabling pre-retrieval ACL predicate pushdown and Reciprocal Rank Fusion (RRF) without operating a separate vector database process. See [Embeddings, DuckDB DuckIR & Hybrid Search](/guides/embeddings-and-search/) and [Install Escurel (AI Clients, Desktop & CLI)](/start/install/) for pinned runtime versions.

## How do I connect Escurel to Claude Code or other AI clients?

For Claude Code and Codex, install the marketplace plugin so the bundled launcher verifies SHA-256 checksums and wires `.mcp.json` automatically; see [Claude Code & Codex Plugins](/guides/claude-code-plugin/). For Claude Desktop (`escurel.mcpb`), VS Code, or any standard HTTP/stdio MCP client, use `escurel connect` or the MCP endpoint documented in [Connect Claude Desktop, Codex, VS Code & MCP](/guides/mcp-and-clients/).

## What is Escurel NOT built for?

- **Real-time rich-text document editing (Google Docs):** Escurel stores plain Markdown and optional Loro CRDT sessions for structured knowledge pages and agent edits, not formatted page layout or comment threads.
- **High-volume log ingestion or arbitrary SQL analytics warehouses:** DuckDB indexes Markdown pages, ingested document chunks, and bounded external views; keep raw telemetry and OLAP tables in dedicated databases and project bounded slices via `sql_view` skills.
- **Vector-only RAG SaaS:** Retrieval is built around typed Escurel skills, explicit `[[wikilinks]]`, and fail-closed pre-retrieval ACLs rather than unstructured chunk dumps.

See [What Is Escurel?](/start/overview/) and [Deployment Tiers: Solo, Hosted Team & Organisation](/deploy/) for scope boundaries and tier trade-offs.

## What license is Escurel released under?

Escurel is source-available under the **Business Source License 1.1 (BSL-1.1)**, converting to **MPL 2.0** five years after first publication. Internal production use is permitted at no cost. Offering Escurel to third parties on a hosted or embedded basis requires a commercial license from DataZoo GmbH (`contact@data-zoo.de`).

## Troubleshooting Quick Checks

### Reading `/readyz` notices and `retrieval_mode`

Inspect the JSON body of `GET /readyz` (or `GET /w/<name>/readyz`), not just the HTTP status code:

| Notice | Meaning & Fix |
|---|---|
| `semantic_search_disabled` | Running on the zero-vector embedder (`ESCUREL_EMBEDDING_PROVIDER=zero`, or `gemini` without `ESCUREL_GEMINI_API_KEY` / `GEMINI_API_KEY`). Offline BM25 works normally; configure a provider key to enable hybrid DuckIR search. |
| `unauthenticated_exposed` | No `ESCUREL_AUTH_OIDC_ISSUER` is configured on a non-loopback listener — every caller acts as a tenant admin. Set an OIDC issuer or bind `127.0.0.1`. |
| `quarantined` | Legacy `type:` frontmatter pages detected. Run `escurel admin migrate-kind` (or offline `escurel admin migrate-kind-files`) before routing traffic. |
| `pages_skipped` | One or more Markdown files failed parsing during boot rebuild (left untouched in `markdown/`). Fix the YAML/frontmatter and run `escurel admin rebuild`. |
| `embedding_auth_failed`, `embedding_unavailable` | A hosted embedding provider rejected the key or could not be reached. Local mode keeps serving BM25 (`fts_only`); read `components.embedding_diagnostic` for provider and HTTP status, fix the key, and restart. |

Solo local mode adds these per-workspace notices:

| Notice | Meaning & Fix |
|---|---|
| `watch_conflicts` | A synced folder contains conflict copies, listed in `watch.conflicts`. Merge them into the canonical page and delete the copy. |
| `watch_errors` | The folder watcher could not process one or more files, listed in `watch.errors`. |
| `watch_degraded` | The watcher itself failed, so external edits are not picked up and the workspace reports not ready. Restart the daemon and check `ulimit -n`. |
| `peer_conflicts` | `PeerMirror` wrote a diverging remote revision beside the canonical page, listed in `peer_sync.conflicts`. Merge as above. |
| `peer_sync_errors` | A `PeerMirror` push or pull failed, listed in `peer_sync.errors`. Check network access, or run `escurel mirror login` again. |
| `rebuilt_from_corruption` | The DuckDB index was corrupt and has been rebuilt from `markdown/` and `blobs/`; details are in `recovery`. |

### High file-descriptor counts (`ulimit -n`)

On Linux or macOS, recursive ingestion (`escurel ingest --recursive`), local folder watchers (`notify`), and active workspaces hold open file handles for Markdown trees, DuckDB WAL files, and HTTP connections. If you hit `Too many open files` during batch ingests or watcher startup, check and raise your descriptor limit:

```sh
ulimit -n          # inspect current soft limit
ulimit -n 8192     # raise for the current shell session
```

For systemd deployments (`ESCUREL_MODE=server`), add `LimitNOFILE=65536` under `[Service]` in `/etc/systemd/system/escurel.service`.

### Choosing Solo, Hosted Team, or Server Mode

- **Solo:** Run `ESCUREL_MODE=local` on your own laptop, with optional multi-device sync via `--sync-dir` or `PeerMirror`.
- **Team & Department (2–25 people):** Use Hosted Escurel Cloud for shared workspaces, SSO/OIDC authentication, and owner-approved draft queues without managing servers or multi-person file sync.
- **Organisation:** Self-host `ESCUREL_MODE=server` for Docker Compose, systemd, OIDC RBAC, `escurel-runner`, `escurel-chat-bridge`, S3/GCS storage, or DuckLake multi-reader scaling (`ESCUREL_MIRROR_MODE=peer` and `ESCUREL_LOCAL_TOKEN_FILE` are refused in server mode).

See [Deployment Tiers: Solo, Hosted Team & Organisation](/deploy/).
