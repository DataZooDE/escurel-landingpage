---
title: Solo Local Mode (ESCUREL_MODE=local)
description: "Run Solo Escurel locally on macOS, Windows, or Linux with ~/Escurel plain Markdown, Escurel Desktop, loopback auth, 0600 tokens, and no Docker required."
---

Local mode (`ESCUREL_MODE=local`) runs `escurel-server` as an offline-capable local daemon with no Docker requirement. It serves multiple named workspaces on one loopback listener, keeps your visible `~/Escurel/<workspace>/` folders restricted to plain Markdown and `blobs/`, and authenticates every request with a local `0600` bearer token.

Need shared workspaces with owner-approval diff queues for 2–25 people? See [Hosted Escurel Cloud (Early Access)](/deploy/hosted-team/).

## Behavioral Differences from Server Mode

Compared with the self-hosted server default (`ESCUREL_MODE=server`), setting `ESCUREL_MODE=local`:

- Separates portable workspace content in `~/Escurel/<workspace>/` (`markdown/` and `blobs/` only) from machine-local runtime state (`config.toml`, `token`, `server.lock`, `workspaces/<name>/escurel.duckdb`, and cached binaries) in native OS app-data directories.
- Defaults the HTTP listener to `127.0.0.1:8080` with a loopback-only bind guard.
- Disables the dedicated Prometheus `/metrics` listener and sets `ESCUREL_FTS_REFRESH_SECS=2` for rapid lexical index updates after local file edits.
- Selects human-readable logs (`ESCUREL_LOG_FORMAT=auto` resolves to `pretty` in local mode and `json` in server mode).
- Mounts the multi-workspace router at `/w/<name>/*` alongside root aliases for `default_workspace`.
- Acquires `server.lock` so only one local daemon opens a workspace's DuckDB index at a time.
- Allows `ESCUREL_MIRROR_MODE=peer` for ownerless OneDrive / Google Drive multi-device sync (`PeerMirror`).

## Folder Split & Per-Platform OS Paths

Configuration, derived DuckDB indexes, bearer tokens, OAuth credentials, and cached binaries never enter `~/Escurel/<workspace>/` or any `--sync-dir` cloud folder:

| Platform | Visible Workspace Folder *(plain `.md` + `blobs/` only)* | Default `config.toml` | OS App Data (`token`, `server.lock`, `workspaces/<name>/escurel.duckdb`, cached binaries) |
|---|---|---|---|
| **macOS** | `~/Escurel/<workspace>/` | `$XDG_CONFIG_HOME/escurel/config.toml` or `~/.config/escurel/config.toml` | `~/Library/Application Support/escurel/` |
| **Linux** | `~/Escurel/<workspace>/` | `$XDG_CONFIG_HOME/escurel/config.toml` or `~/.config/escurel/config.toml` | `$XDG_DATA_HOME/escurel/` or `~/.local/share/escurel/` |
| **Windows** | `%USERPROFILE%\Escurel\<workspace>\` | `%APPDATA%\escurel\config.toml` | `%LOCALAPPDATA%\escurel\` |

Path-overlap guards reject any configuration where a synced workspace folder overlaps OS app data, preventing derived `.duckdb` files and bearer tokens from syncing to external cloud storage.

## Escurel Desktop & Headless Linux Fallback

On macOS, Windows, and desktop Linux, **Escurel Desktop** wraps this local daemon in a menu-bar and system-tray interface providing daemon status, workspace switching, direct folder access, 1-click AI client wiring, conflict badges, backup triggers, and login autostart. See [Escurel Desktop, VS Code Extension & TUI](/deploy/vscode-and-tui/) for full UI details.

On headless Linux workstations, WSL, or SSH sessions without a display server, Escurel skips the GUI layer and runs `escurel-server --local` in the background alongside the CLI and `escurel ui`.

## Security Guardrails

### 1. `0600` Local Bearer Token

`escurel init` (or first-use plugin self-bootstrap) generates a random hex bearer token written atomically with mode `0600` at `ESCUREL_LOCAL_TOKEN_FILE` (default `<data_dir>/token`). The CLI, Escurel Desktop, and the VS Code extension (`escurel.auth.localTokenFile`) authenticate using this token. In `ESCUREL_MODE=server`, setting `ESCUREL_LOCAL_TOKEN_FILE` is refused at boot.

### 2. Loopback-Only Guard

Local mode binds to `127.0.0.1:8080` by default and refuses non-loopback addresses unless you explicitly pass `escurel init --allow-non-loopback` (or set `allow_non_loopback = true` under `[server]` in `config.toml`). The VS Code extension also refuses to transmit `localTokenFile` to non-loopback URLs.

### 3. Single-Daemon `server.lock`

`escurel up` acquires `server.lock` in OS app data so two daemons never contend over the same single-writer DuckDB database. `escurel status`, `escurel doctor`, and Escurel Desktop inspect this lock to report running, stale, or stopped state accurately.

## Multi-Workspace HTTP & WebSocket Router

One local daemon serves every workspace declared in `config.toml` under `/w/<name>/`:

| Endpoint | Purpose |
|---|---|
| `GET /w/<name>/healthz` | Dependency-free liveness probe for workspace `<name>` |
| `GET /w/<name>/readyz` | Readiness, `components.embedding_provider`, `notices`, `watch` sync status, and `sync_conflicts` list |
| `POST /w/<name>/mcp` | Streamable HTTP MCP endpoint scoped to workspace `<name>` |
| `POST /w/<name>/ingest` | Direct document ingestion endpoint |
| `POST /w/<name>/ingest/upload` | Base64 JSON document upload endpoint (`ingest_upload`, 16 MiB body cap) |
| `GET /w/<name>/blob/<page_id>` | Download original uploaded bytes retained in `blobs/` |
| `GET /w/<name>/ws` | Live WebSocket stream for Loro CRDT sessions |
| `POST /shutdown` | Graceful daemon stop (loopback-only + authenticated) |

Root paths (`/healthz`, `/readyz`, `/mcp`, `/ingest`, `/ws`) alias to the configured `default_workspace`.

## Lifecycle Commands

```sh
# 1. Initialize default workspace in ~/Escurel/personal/ + OS-local config.toml + 0600 token
escurel init --pack personal-kb

# 2. Add a second isolated workspace synced across your devices via OneDrive
escurel workspace add work --pack personal-kb --sync-dir ~/OneDrive/Escurel/work

# 3. Start the daemon (or run --foreground; managed automatically by Escurel Desktop)
escurel up

# 4. Inspect daemon health, active workspaces, and retrieval mode
escurel status
escurel doctor --format table

# 5. Stop gracefully (sends authenticated loopback POST /shutdown)
escurel down          # add --force if the process is unresponsive
```

When using `escurel mcp --autostart` (the default for `escurel.mcpb`, the Claude Code & Codex plugins, and `escurel connect`), the stdio bridge starts `escurel-server --local` on demand if no daemon is running.

### Graceful `POST /shutdown`

`escurel down` sends an authenticated `POST /shutdown` request to the daemon. Any non-loopback call is rejected with `POST /shutdown is only permitted from loopback`. Upon accepting a valid call, the server drains in-flight requests (bounded by `ESCUREL_SHUTDOWN_DRAIN_SECS`, default `25`), flushes file watchers, releases `server.lock`, and closes DuckDB before exiting.

## Troubleshooting Local Mode

- **Conflict copies appear after offline edits:** Inspect Escurel Desktop, `escurel status`, `escurel doctor`, or `GET /w/<name>/readyz`. Neither folder watchers nor `PeerMirror` silently overwrite concurrent edits; follow the triage steps in [Workspaces & Solo Multi-Device Sync](/guides/workspaces-and-sync/).
- **Re-embed cost guard pauses startup:** Switching embedding provider or model above `reembed_confirm_threshold` requires explicit confirmation via `escurel up --confirm-reembed`.
- **Zero-install CLI diagnostics:** Run `uvx escurel doctor --format table` to inspect an installation without modifying system packages.

## Next Steps

- Install Escurel Desktop, AI client plugins, or CLI (and check OS/version compatibility): [Install Escurel](/start/install/)
- Sync across multiple personal devices: [Workspaces & Solo Multi-Device Sync](/guides/workspaces-and-sync/)
- Move a 2–25 person team to managed shared workspaces: [Team & Department — Hosted Escurel Cloud](/deploy/hosted-team/)
- Review all `config.toml` keys and environment variables: [Environment Variables & config.toml](/reference/env/)
