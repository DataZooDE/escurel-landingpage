---
title: Backups, Restore & Self-Healing DuckDB
description: Back up canonical Markdown and blobs cleanly without tokens or derived indexes, restore in one command, and rely on self-healing DuckDB 2.0.1 rebuilds.
---

Escurel treats your plain files as the sole source of truth. Your local `escurel.duckdb` database is a **pure derived index** that can be deleted or rebuilt at any time without losing knowledge.

## Create a canonical backup (`escurel backup`)

```sh
# Create a timestamped .tar.gz archive and retain the latest 7 for this workspace
escurel backup --keep 7

# Write archives to a custom directory (and disable pruning with --keep 0)
escurel backup --out ~/Backups/escurel --keep 0

# Back up a specific workspace
escurel --workspace team backup --keep 7
```

By default, archives are written to `<data_dir>/backups/` as `escurel-<workspace>-<timestamp>.tar.gz`.

| Flag | Default | Purpose |
|---|---|---|
| `--out <dir>` | `<data_dir>/backups` | Directory where `.tar.gz` archives are saved. |
| `--keep <n>` | `7` | Number of backup archives to keep for this workspace (`0` disables pruning). |

## What is included vs excluded

`escurel backup` is deliberately designed so archives are portable, small, and safe to store without leaking credentials:

| Included (canonical inputs) | Excluded (derived state & secrets) |
|---|---|
| `markdown/` (skills, instances, document overlay pages) | `*.duckdb`, `*.duckdb.wal`, `*.duckdb.tmp`, `*.duckdb.corrupt.*` |
| `blobs/` (original ingested PDF, DOCX, PPTX, XLSX files) | `token`, `*.token`, `oauth/`, `credentials.json`, `client_secret.json`, `secrets.*`, `.env` / `.env.*` |
| `config.toml` (workspace layout & settings) | `server.lock`, `server.log`, `watch-state.json`, `peer-state.json`, `*.md.tmp`, `blobs/inbox/`, `.DS_Store`, `Thumbs.db` |

## Restore from a backup (`escurel restore`)

```sh
# Restore into an empty target workspace
escurel restore ~/.local/share/escurel/backups/escurel-personal-20261219T120000Z.tar.gz

# Overwrite existing markdown/ and blobs/ files in the target workspace
escurel restore /path/to/archive.tar.gz --force

# Restore into a named workspace
escurel --workspace team restore /path/to/archive.tar.gz --force
```

After restoring, run `escurel up` — Escurel detects the restore marker and rebuilds `escurel.duckdb` cleanly from the restored `markdown/` and `blobs/` files.

:::tip[Verify before overwriting]
Pass `--force` only when you intentionally want to replace existing canonical files in the target workspace. Archives are checked against path-traversal, reserved-name, and size limits during restore.
:::

## Self-healing DuckDB 2.0.1 rebuilds

If your local `escurel.duckdb` file is accidentally deleted, truncated, or corrupted (for instance after a hard power loss):

1. On startup (`escurel up`), local mode runs a read-only integrity check.
2. If corruption is detected, Escurel quarantines the damaged file (`*.duckdb.corrupt.*`).
3. It rebuilds a fresh DuckDB 2.0.1 index directly from canonical `markdown/` and `blobs/`.

Your notes, decisions, wikilinks, and original documents remain intact.

## Check health after recovery

```sh
escurel up
escurel status --format table
escurel doctor --format table
```

Confirm `/readyz` shows your expected workspace, `retrieval_mode` (`fts_only` or `hybrid`), and zero unresolved `sync_conflicts` or `pages_skipped` notices.

## Next steps

- Check how local mode isolates OS data and tokens: [Local mode](/deploy/local-mode/)
- Troubleshoot `/readyz` notices and common errors: [FAQ & troubleshooting](/reference/faq/)
