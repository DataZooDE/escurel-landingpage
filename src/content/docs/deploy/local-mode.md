---
title: Solo Local Mode (ESCUREL_MODE=local)
description: "Run Solo Escurel locally on macOS, Windows, or Linux with clean ~/Escurel folders, Tauri tray companion, loopback auth, 0600 tokens, and zero Docker."
---

Local mode (`ESCUREL_MODE=local`) powers the **Solo (1 person)** tier — turning `escurel-server` into a zero-Docker, offline-capable desktop daemon wrapped by the **Escurel Desktop (Tauri v2 Menu Bar / System Tray)** app and CLI. It manages multiple named workspaces on one loopback listener, keeps your visible `~/Escurel/<workspace>/` folders completely free of hidden files, and protects every endpoint with a `0600` bearer token.

Need shared workspaces with owner-approval diff queues for **2–25 people**? See [Team & Department — Hosted Escurel Cloud](/deploy/hosted-team/).

## What `ESCUREL_MODE=local` Changes

Compared with the self-hosted server default (`ESCUREL_MODE=server`), setting `ESCUREL_MODE=local`:

- Separates portable knowledge in **`~/Escurel/<workspace>/`** (plain `.md` + `blobs/` only) from machine-local state (`config.toml`, `token`, `server.lock`, `workspaces/<name>/escurel.duckdb`, and cached binaries) inside native **OS app data** paths.
- Defaults the HTTP listener to `127.0.0.1:8080` with a strict loopback-only guard.
- Turns off the dedicated Prometheus `/metrics` listener and sets `ESCUREL_FTS_REFRESH_SECS=2` for near-instant lexical search after edits.
- Uses **pretty logs** (`ESCUREL_LOG_FORMAT=auto` resolves to `pretty` in local mode, `json` in server mode).
- Mounts the **multi-workspace router** at `/w/<name>/*` plus root aliases for the default workspace.
- Acquires `server.lock` so only one local daemon manages a data directory at a time.
- Permits `ESCUREL_MIRROR_MODE=peer` for ownerless OneDrive / Google Drive Solo multi-device sync (`PeerMirror`).

## Clean Folder Split & OS-Local File Layout

Config, indexes, secrets, and cached binaries never enter `~/Escurel/<workspace>/` or any `--sync-dir` cloud folder:

| Platform | Visible Workspace Folder *(plain `.md` + `blobs/` only)* | Default `config.toml` | OS App Data (`token`, `server.lock`, `workspaces/<name>/escurel.duckdb`, cached binaries) |
|---|---|---|---|
| **macOS** | `~/Escurel/<workspace>/` | `$XDG_CONFIG_HOME/escurel/config.toml` or `~/.config/escurel/config.toml` | `~/Library/Application Support/escurel/` |
| **Linux** | `~/Escurel/<workspace>/` | `$XDG_CONFIG_HOME/escurel/config.toml` or `~/.config/escurel/config.toml` | `$XDG_DATA_HOME/escurel/` or `~/.local/share/escurel/` |
| **Windows** | `%USERPROFILE%\Escurel\<workspace>\` | `%APPDATA%\escurel\config.toml` | `%LOCALAPPDATA%\escurel\` |

Path-overlap guards reject any configuration where a synced workspace directory overlaps OS app data, guaranteeing derived `.duckdb` files and bearer tokens never sync to the cloud.

## Desktop Tray Companion & Headless Fallback

On macOS, Windows, and desktop Linux, **Escurel Desktop** wraps this local daemon in a slim **Tauri v2 Menu Bar / System Tray** companion:

- Live daemon status dot and one-click workspace switcher
- Instant shortcut to open `~/Escurel` in Finder, Explorer, or Files
- 1-click connectors for Claude Desktop, Claude Code, Codex, and VS Code
- Sync conflict indicator, backup trigger, `escurel doctor` check, and login autostart

On headless Linux workstations, WSL, or SSH sessions without a display server, Escurel degrades cleanly to running `escurel-server --local` in the background alongside the CLI and `escurel ui`.

## Security Guardrails

### 1. `0600` Local Bearer Token

`escurel init` (or first-use plugin self-bootstrap) generates a random hex bearer token written atomically with mode `0600` (`ESCUREL_LOCAL_TOKEN_FILE`, default `<data_dir>/token`). The CLI, Tray app, and VS Code extension (`escurel.auth.localTokenFile`) authenticate using this token. In `ESCUREL_MODE=server`, setting `ESCUREL_LOCAL_TOKEN_FILE` is refused at boot.

### 2. Loopback-Only Guard

Local mode binds to `127.0.0.1:8080` by default and refuses non-loopback bind addresses unless you explicitly pass `escurel init --allow-non-loopback` (or set `allow_non_loopback = true` under `[server]` in `config.toml`). The VS Code extension also refuses to send `localTokenFile` to non-loopback URLs.

### 3. Single-Daemon `server.lock`

`escurel up` acquires `server.lock` in OS app data so two daemons never contend over the same single-writer DuckDB 2.0.1 files. `escurel status`, `escurel doctor`, and the Tray popover inspect this lock to report running, stale, or stopped state cleanly.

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
# 1. Initialize default workspace in ~/Escurel/personal + OS-local config.toml + 0600 token
escurel init --pack personal-kb

# 2. Add a second isolated workspace synced across your devices via OneDrive
escurel workspace add work --pack personal-kb --sync-dir ~/OneDrive/Escurel/work

# 3. Start the daemon (or run --foreground; managed automatically by the Tray app)
escurel up

# 4. Inspect daemon health, active workspaces, and retrieval mode
escurel status
escurel doctor --format table

# 5. Stop gracefully (calls authenticated loopback POST /shutdown)
escurel down          # add --force if the process is unresponsive
```

When using `escurel mcp --autostart` (the default for `escurel.mcpb`, the Claude Code & Codex plugins, and `escurel connect`), the stdio bridge starts `escurel-server --local` automatically if no daemon is running yet.

### Graceful `POST /shutdown`

`escurel down` sends an authenticated `POST /shutdown` request to the daemon. Any non-loopback request is rejected with `POST /shutdown is only permitted from loopback`. On receiving a valid shutdown call, the server drains in-flight requests (bounded by `ESCUREL_SHUTDOWN_DRAIN_SECS`, default `25`), flushes watchers, releases `server.lock`, and closes DuckDB cleanly.

## Troubleshooting Local Mode

- **Conflict copies appear after offline edits:** Check the Tray popover, `escurel status`, `escurel doctor`, or `GET /w/<name>/readyz`. Local folder watchers and `PeerMirror` never overwrite concurrent edits silently.
- **Re-embed cost guard triggered:** Changing embedding provider or model above `reembed_confirm_threshold` pauses startup until you pass `escurel up --confirm-reembed`.
- **Zero-install CLI testing:** Run `uvx escurel doctor --format table` to test without modifying installed binaries.

## Next Steps

- Install inside Claude Desktop, Claude Code, Codex, or via the Desktop Tray app: [Install Escurel](/start/install/)
- Sync across your own laptops cleanly: [Workspaces & Solo multi-device sync](/guides/workspaces-and-sync/)
- Scale to 2–25 teammates with owner approval and zero server ops: [Team & Department — Hosted Escurel Cloud](/deploy/hosted-team/)
- Review all config keys in [Environment Variables & config.toml](/reference/env/)
