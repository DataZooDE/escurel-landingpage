---
title: Local Mode (ESCUREL_MODE=local)
description: "Run Escurel locally on macOS, Windows, or Linux with loopback auth, 0600 bearer tokens, multi-workspace /w/<name>/mcp routing, and zero Docker."
---

Local mode (`ESCUREL_MODE=local`) turns `escurel-server` into a zero-Docker, single-user or small-team desktop daemon. It manages multiple named workspaces on one loopback listener, keeps derived indexes strictly in OS-local app data, and protects every endpoint with a `0600` bearer token.

## What `ESCUREL_MODE=local` Changes

Compared with the server default (`ESCUREL_MODE=server`), setting `ESCUREL_MODE=local`:

- Resolves `config.toml`, `token`, `server.lock`, and `workspaces/<name>/escurel.duckdb` using native **OS-local paths** instead of `/data`.
- Defaults the HTTP listener to `127.0.0.1:8080` (enforcing a loopback-only guard).
- Turns off the dedicated Prometheus `/metrics` listener and sets `ESCUREL_FTS_REFRESH_SECS=2` for near-instant lexical search after edits.
- Uses **pretty logs** (`ESCUREL_LOG_FORMAT=auto` resolves to `pretty` in local mode, `json` in server mode).
- Mounts the **multi-workspace router** at `/w/<name>/*` plus root aliases for the default workspace.
- Acquires `server.lock` so only one local daemon manages a data directory at a time.
- Permits `ESCUREL_MIRROR_MODE=peer` for ownerless OneDrive / Google Drive cloud peer sync (`PeerMirror`).

## OS-Local File Layout

Config and runtime state never enter any `--sync-dir` cloud folder:

| Platform | Default `config.toml` | Default OS-Local Data Dir (`token`, `server.lock`, `workspaces/<name>/escurel.duckdb`) |
|---|---|---|
| **macOS** | `$XDG_CONFIG_HOME/escurel/config.toml` or `~/.config/escurel/config.toml` | `~/Library/Application Support/escurel/` |
| **Linux** | `$XDG_CONFIG_HOME/escurel/config.toml` or `~/.config/escurel/config.toml` | `$XDG_DATA_HOME/escurel/` or `~/.local/share/escurel/` |
| **Windows** | `%APPDATA%\escurel\config.toml` | `%LOCALAPPDATA%\escurel\` |

Inside a synced folder (`--sync-dir`), **only** `markdown/` and `blobs/` ever live on disk. Hidden databases, locks, and bearer tokens are rejected by path-overlap guards if a synced directory overlaps OS-local app data.

## Security Guardrails

### 1. `0600` Local Bearer Token

`escurel init` generates a random hex bearer token written atomically with mode `0600` (`ESCUREL_LOCAL_TOKEN_FILE`, default `<data_dir>/token`). Both the CLI and VS Code extension (`escurel.auth.localTokenFile`) authenticate using this token. In `ESCUREL_MODE=server`, setting `ESCUREL_LOCAL_TOKEN_FILE` is refused at boot.

### 2. Loopback-Only Guard

Local mode binds to `127.0.0.1:8080` by default and refuses non-loopback bind addresses unless you explicitly pass `escurel init --allow-non-loopback` (or set `allow_non_loopback = true` under `[server]` in `config.toml`). The VS Code extension also refuses to send `localTokenFile` to non-loopback URLs.

### 3. Single-Daemon `server.lock`

`escurel up` acquires `server.lock` in the OS-local data directory so two daemons never contend over the same single-writer DuckDB 2.0.1 files. `escurel status` and `escurel doctor` inspect this lock to report running, stale, or stopped state cleanly.

## Multi-Workspace HTTP & WebSocket Router

A single local daemon serves every workspace declared in `config.toml` under `/w/<name>/`:

| Endpoint | Purpose |
|---|---|
| `GET /w/<name>/healthz` | Dependency-free liveness probe for workspace `<name>` |
| `GET /w/<name>/readyz` | Readiness, `components.embedding_provider`, `notices`, `watch` sync status, and `peer_sync` conflict list |
| `POST /w/<name>/mcp` | Streamable HTTP MCP endpoint scoped to workspace `<name>` |
| `POST /w/<name>/ingest` | Direct document ingestion endpoint |
| `POST /w/<name>/ingest/upload` | Base64 JSON document upload endpoint (`ingest_upload`) |
| `GET /w/<name>/blob/<page_id>` | Download original uploaded bytes retained in `blobs/` |
| `GET /w/<name>/ws` | Live WebSocket stream for Loro CRDT sessions |
| `POST /shutdown` | Graceful daemon stop (strictly loopback-only + authenticated) |

Root paths (`/healthz`, `/readyz`, `/mcp`, `/ingest`, `/ws`) alias to the configured `default_workspace`.

## Lifecycle Commands

```sh
# 1. Initialize default workspace + OS-local config.toml + 0600 token
escurel init --pack personal-kb

# 2. Add a second isolated workspace backed by a synced folder
escurel workspace add team --pack personal-kb --sync-dir ~/OneDrive/Shared/TeamKB

# 3. Start the daemon (or run --foreground)
escurel up

# 4. Inspect daemon health, active workspaces, and retrieval mode
escurel status
escurel doctor --format table

# 5. Stop gracefully (calls authenticated loopback POST /shutdown)
escurel down          # add --force if the process is unresponsive
```

When using `escurel mcp --autostart` (the default for `escurel connect claude-code` and the Claude Code plugin), the stdio bridge launches `escurel-server --local` automatically if no daemon is running yet.

### Graceful `POST /shutdown`

`escurel down` sends an authenticated `POST /shutdown` request to the daemon. Any non-loopback request is rejected with `POST /shutdown is only permitted from loopback`. On receiving a valid shutdown call, the server drains in-flight requests (bounded by `ESCUREL_SHUTDOWN_DRAIN_SECS`, default `25`), flushes watchers, releases `server.lock`, and closes DuckDB cleanly.

## Troubleshooting Local Mode

- **Conflict copies appear after offline edits:** Check `escurel status`, `escurel doctor`, or `GET /w/<name>/readyz`. Local folder watchers and `PeerMirror` never overwrite concurrent edits silently.
- **Re-embed cost guard triggered:** Changing embedding provider or model above `reembed_confirm_threshold` pauses startup until you pass `escurel up --confirm-reembed`.
- **Homebrew background service:** On macOS/Linux via Homebrew, you can also manage `escurel-server --local` with `brew services start escurel`.

## Next Steps

- Connect clients via [Connect Claude Desktop, VS Code & MCP Clients](/guides/mcp-and-clients/).
- Configure cloud sync in [Workspaces, Multi-Device & Team Sync](/guides/workspaces-and-sync/).
- Review all config keys in [Environment Variables & config.toml](/reference/env/).
