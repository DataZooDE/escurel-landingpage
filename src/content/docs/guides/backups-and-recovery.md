---
title: Backups, Restore & Self-Healing DuckDB
description: "Back up canonical Markdown and blobs without tokens or derived indexes, restore with escurel restore, and rely on automatic DuckDB index rebuilds."
---

Your plain files under `markdown/` and `blobs/` are the only source of truth. The local `escurel.duckdb` database is a **derived index** that can be deleted or rebuilt at any time without losing workspace content.

## Create a Canonical Backup (`escurel backup`)

```sh
# Create a timestamped .tar.gz archive and retain the latest 7 for this workspace
escurel backup --keep 7

# Write archives to a custom directory (and disable pruning with --keep 0)
escurel backup --out ~/Backups/escurel --keep 0

# Back up a specific named workspace
escurel --workspace team backup --keep 7
```

By default, archives are written to `<data_dir>/backups/` as `escurel-<workspace>-<timestamp>.tar.gz`.

| Flag | Default | Purpose |
|---|---|---|
| `--out <dir>` | `<data_dir>/backups` | Output directory for `.tar.gz` archives. |
| `--keep <n>` | `7` | Number of archives to retain per workspace (`0` disables pruning). |

## What Is Included vs Excluded (Workspace vs OS App Data)

`escurel backup` reads canonical inputs from both the visible workspace folder (`~/Escurel/<workspace>/` or `--sync-dir`) and OS config, while stripping derived indexes, runtime locks, and secrets. See [Solo Local Mode](/deploy/local-mode/) for exact per-platform directory paths.

| Location | Path | Status | Reason |
|---|---|---|---|
| **Workspace folder** | `markdown/` | **Included** | Canonical skills, instances, and document overlay pages |
| **Workspace folder** | `blobs/` | **Included** | Original ingested PDF, DOCX, PPTX, XLSX, and binary files |
| **Workspace folder** | `blobs/inbox/`, `*.md.tmp`, `.DS_Store`, `Thumbs.db` | **Excluded** | Transient staging files and OS metadata |
| **OS config dir** | `config.toml` | **Included** | Workspace layout and non-secret settings |
| **OS app data** | `*.duckdb`, `*.duckdb.wal`, `*.duckdb.tmp`, `*.duckdb.corrupt.*` | **Excluded** | Derived DuckDB index rebuilt automatically on startup |
| **OS app data** | `token`, `*.token`, `oauth/`, `credentials.json`, `client_secret.json`, `secrets.*`, `.env` / `.env.*` | **Excluded** | Machine-local bearer tokens and OAuth/API secrets |
| **OS app data** | `server.lock`, `server.log`, `watch-state.json`, `peer-state.json` | **Excluded** | Ephemeral daemon locks, logs, and sync cursors |

## Restore from a Backup (`escurel restore`)

```sh
# Restore into an empty target workspace
escurel restore ~/.local/share/escurel/backups/escurel-personal-20261219T120000Z.tar.gz

# Overwrite existing markdown/ and blobs/ files in the target workspace
escurel restore /path/to/archive.tar.gz --force

# Restore into a named workspace
escurel --workspace team restore /path/to/archive.tar.gz --force
```

Run `escurel up` after restoring—Escurel detects the restore marker and rebuilds `escurel.duckdb` from the restored `markdown/` and `blobs/` trees.

:::tip[Verify before overwriting]
Pass `--force` only when you intend to replace existing canonical files in the target workspace. Restore validates archives against path-traversal, reserved-name, and size limits before extracting.
:::

## Self-Healing DuckDB Rebuilds

If `escurel.duckdb` is deleted, truncated, or corrupted (for example after an unexpected power loss):

1. On startup (`escurel up`), local mode runs a read-only integrity check.
2. If corruption is detected, Escurel moves the damaged database aside (`*.duckdb.corrupt.*`).
3. It builds a fresh DuckDB index from canonical `markdown/` and `blobs/`.

Notes, decisions, `[[wikilinks]]`, and uploaded blobs remain intact.

## Post-Recovery Verification

```sh
escurel up
escurel status --format table
escurel doctor --format table
```

Confirm `/readyz` reports the expected workspace, `retrieval_mode` (`fts_only` or `hybrid`), and no `watch_conflicts`, `peer_conflicts`, or `pages_skipped` notices.

## Next Steps

- Per-platform workspace vs OS app-data layout: [Solo Local Mode (`ESCUREL_MODE=local`)](/deploy/local-mode/)
- Troubleshoot `/readyz` notices and startup errors: [FAQ & Troubleshooting](/reference/faq/)
