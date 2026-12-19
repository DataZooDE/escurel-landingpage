---
title: FAQ & Troubleshooting
description: "Answers to common Escurel questions: /readyz retrieval_mode notices, DuckDB DuckIR offline mode, sync conflicts, MCP profile limits, and BSL-1.1 license."
---

Quick answers to the most common questions about running, syncing, scaling, and troubleshooting Escurel.

## Does Escurel require Docker or an external embedding API key to start?

No. Local mode (`ESCUREL_MODE=local`) runs natively on macOS (Apple Silicon), Linux (`amd64`), and Windows (`amd64`) with **zero Docker** and **zero API key**. `escurel init --pack personal-kb` defaults to `provider = zero`, giving you fast, `$0` offline **BM25 full-text search** with zero network egress. Turn on hosted embeddings (`gemini`, `openai`, or `openrouter`) anytime — Escurel protects you with a re-embed cost guard (`--confirm-reembed`) before re-embedding an existing corpus.

## Why does Escurel default to a 10-tool (`< 8 KB`) MCP profile?

Large MCP tool lists silently consume thousands of prompt tokens on every conversation turn before you even ask a question. Escurel's `personal` profile exposes **10 core tools** (`list_skills`, `list_instances`, `search`, `resolve`, `expand`, `neighbours`, `update_page`, `delete_page`, `ingest_upload`, `provenance_ancestry`) in a compact discovery payload strictly **under 8 KB** (enforced by automated tests). Combined with the `search → resolve → expand` recall pattern, agents fetch only the exact passages they need. When you need drafts, events, or admin controls, switch to `knowledge` (15 tools), `agent` (52 tools), or `full` (110 tools) — and remember that `?profile=` / `X-Escurel-Profile` can only narrow, never widen, the server's ceiling.

## What happens if my local `escurel.duckdb` file is deleted or corrupted?

Only `markdown/` and `blobs/` are canonical. `escurel.duckdb` (including its relational metadata, typed `links`, `resolved_links` view, BM25 FTS index, and `DUCKIR_VSS` vectors) is a purely derived index stored in OS-local app data. If it is deleted or damaged, simply restart Escurel — the index **rebuilds automatically** from canonical Markdown and blobs (`ESCUREL_REBUILD_INDEX_ON_BOOT=if-missing`). You can also trigger an explicit rebuild anytime with `escurel admin rebuild`.

## How does Escurel sync via OneDrive or Google Drive without corrupting DuckDB?

Never put a live DuckDB database inside a cloud-synced folder. When you configure `--sync-dir ~/OneDrive/Escurel` (or Google Drive Desktop, Dropbox, or an Obsidian vault), Escurel keeps a hard boundary: **only plain `markdown/` and `blobs/` files** enter the synced folder. `escurel.duckdb`, `server.lock`, `config.toml`, and your `0600` bearer token remain strictly inside OS-local app data (`~/Library/Application Support/escurel/`, `~/.local/share/escurel/`, or `%LOCALAPPDATA%\escurel\`). Path-overlap guards refuse configs where a synced directory overlaps OS-local state. On headless Linux machines without a desktop sync client, use `escurel mirror login onedrive|gdrive` (`PeerMirror` over RFC 8628 device-code OAuth).

## What happens when two devices edit the same Markdown note offline?

Escurel **never silently overwrites concurrent edits**. In local synced folders, OS conflict copies (such as `*-LAPTOP.md` or `*(conflicted copy)*`) are detected automatically by the `notify` file watcher. In `PeerMirror`, concurrent cloud edits are saved side by side as `<name>.conflict-<device>-<ts>.md`. In both cases, conflicts surface immediately in `/w/<name>/readyz`, `escurel doctor`, `escurel ui`, and the VS Code extension's **Sync Conflicts** tree so you can diff, merge, and remove the duplicate cleanly.

## What is DuckIR and why does Escurel use DuckDB 2.0.1?

**DuckIR (`DUCKIR_VSS`)** is Escurel's default vector-index backend on **DuckDB 2.0.1** (replacing legacy `vss` HNSW). It provides transactional vector persistence inside the same single DuckDB file as relational metadata, typed `links`, and BM25 full-text search — with **pre-retrieval ACL predicate pushdown** fused via Reciprocal Rank Fusion (RRF). That gives you hybrid semantic + lexical search without running a separate vector database daemon.

## How do I connect Escurel to Claude Code?

The recommended path is the official **Claude Code marketplace plugin**, which bundles 6 skills (`escurel-setup`, `escurel-knowledge`, `escurel-ingest`, `escurel-modeling`, `escurel-sync`, `escurel-operate`), 6 slash commands (`/escurel:setup`, `/escurel:remember`, `/escurel:recall`, `/escurel:ingest`, `/escurel:sync-check`, `/escurel:diagnose`), and a dual-mode `.mcp.json` entry that works for both local workspaces and remote servers:

```text
/plugin marketplace add DataZooDE/escurel
/plugin install escurel@escurel
```

If you prefer standalone MCP registration (or are configuring Claude Desktop or VS Code), run `escurel connect claude-code`, `escurel connect claude-desktop`, or `escurel connect vscode` — all default to `--profile personal` (`< 8 KB`).

## What license is Escurel released under?

Escurel is source-available under the **Business Source License 1.1 (BSL-1.1)**, converting to **MPL 2.0** five years after first publication. Internal production use is permitted at no cost. Offering Escurel to third parties on a hosted or embedded basis requires a commercial license from DataZoo GmbH (`contact@data-zoo.de`).

## Troubleshooting Quick Checks

### Reading `/readyz` notices and `retrieval_mode`

Always inspect the JSON body of `GET /readyz` (or `GET /w/<name>/readyz`), not just the HTTP status code:

| Notice | Meaning & Fix |
|---|---|
| `semantic_search_disabled` | Running on the zero-vector embedder (`ESCUREL_EMBEDDING_PROVIDER=zero`, or `gemini` without `ESCUREL_GEMINI_API_KEY` / `GEMINI_API_KEY`). Offline BM25 works normally; configure a provider key to enable hybrid DuckIR search. |
| `unauthenticated_exposed` | No `ESCUREL_AUTH_OIDC_ISSUER` is configured on a non-loopback listener — every caller acts as a tenant admin. Set an OIDC issuer or bind `127.0.0.1`. |
| `quarantined` | Legacy `type:` frontmatter pages detected. Run `escurel admin migrate-kind` (or offline `escurel admin migrate-kind-files`) before routing traffic. |
| `pages_skipped` | One or more Markdown files failed parsing during boot rebuild (left untouched in `markdown/`). Fix the YAML/frontmatter and run `escurel admin rebuild`. |

### High file-descriptor counts (`ulimit -n`)

On Linux or macOS, recursive ingestion (`escurel ingest --recursive`), local folder watchers (`notify`), and active workspaces hold open file handles for Markdown trees, DuckDB WAL files, and HTTP connections. If you hit `Too many open files` during large batch ingests or watcher startup, check and raise your shell/service descriptor limit:

```sh
ulimit -n          # inspect current soft limit
ulimit -n 8192     # raise for the current shell session
```

For systemd deployments (`ESCUREL_MODE=server`), add `LimitNOFILE=65536` under `[Service]` in `/etc/systemd/system/escurel.service`.

### Local vs Server Mode quick reminder

Use **`ESCUREL_MODE=local`** for solo laptops and small teams syncing via cloud folders or `PeerMirror`. Use **`ESCUREL_MODE=server`** for Docker Compose, systemd, OIDC RBAC, `escurel-runner`, `escurel-chat-bridge`, or DuckLake multi-reader scaling (`ESCUREL_MIRROR_MODE=peer` and `ESCUREL_LOCAL_TOKEN_FILE` are intentionally refused in server mode). See [Deployment Modes: Local vs Team Server](/deploy/).
