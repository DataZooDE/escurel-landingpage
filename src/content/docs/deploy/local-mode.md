---
title: Solo Local Mode (ESCUREL_MODE=local)
description: "Run Solo Escurel locally on macOS, Windows, or Linux with ~/Escurel plain Markdown, Escurel Desktop, loopback auth, 0600 tokens, and no Docker required."
---

Local mode (`ESCUREL_MODE=local`) runs `escurel-server` as an offline-capable local daemon with no Docker requirement. It serves multiple named workspaces on one loopback listener, keeps your visible `~/Escurel/<workspace>/` folders restricted to plain Markdown and `blobs/`, and authenticates every request with a local `0600` bearer token.

Need shared workspaces with owner-approval diff queues for 2–25 people? See [Hosted Escurel Cloud (Early Access)](/deploy/hosted-team/).

## Behavioral Differences from Server Mode

Compared with the self-hosted server default (`ESCUREL_MODE=server`), setting `ESCUREL_MODE=local`:

- Separates portable workspace content in `~/Escurel/<workspace>/` (`markdown/` and `blobs/` only) from machine-local state: `config.toml` in the OS config directory, and `token`, `server.lock`, `workspaces/<name>/escurel.duckdb`, and cached binaries in the OS app-data directory.
- Defaults the HTTP listener to `127.0.0.1:8080` with a loopback-only bind guard and automatic fallback to a free port in `127.0.0.1:18420..=18499` when `8080` is occupied (the opt-in Solo runner uses `127.0.0.1:18520..=18599`).
- Disables the dedicated Prometheus `/metrics` listener and sets `ESCUREL_FTS_REFRESH_SECS=2` for rapid lexical index updates after local file edits.
- Selects human-readable logs (`ESCUREL_LOG_FORMAT=auto` resolves to `pretty` in local mode and `json` in server mode).
- Mounts the multi-workspace router at `/w/<name>/*` alongside root aliases for `default_workspace`.
- Trims the raw `/w/<name>/mcp` tool ceiling from `110` to **`76` tools** (excluding `34` cloud, multi-tenant, OIDC-bridge, and remote-store-mirror tools on both `tools/list` and `tools/call` with `-32001` / `local_mode_restricted`); `?profile=personal` stays at `10` tools (`< 8 KB`).
- Acquires `server.lock.guard` alongside `server.lock` so only one local daemon opens a workspace's DuckDB index at a time while keeping `server.lock` JSON atomically readable across macOS, Linux, and Windows.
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

On macOS, Windows, and desktop Linux, **Escurel Desktop** wraps this local daemon in a native app with menu-bar/system-tray controls, a built-in **Knowledge Explorer** (`Explore`, shared Lit UI kit with VS Code and MCP Apps), a clickable **Running** status opening **Runtime Details** (live processes, DuckDB sizes, MCP tools/apps, and ANSI-stripped redacted logs), workspace switching, direct folder access, 1-click AI client wiring, conflict badges, backup triggers, and login autostart. See the [Escurel Desktop UI & Visual Tour](/guides/desktop-ui/) for every view, or [Escurel Desktop, VS Code Extension & TUI](/deploy/vscode-and-tui/) to compare interfaces.

<figure class="doc-shot">
  <img src="/images/ui/desktop-runtime-processes.png" width="1220" height="780" loading="lazy" decoding="async" alt="Escurel Desktop Runtime Details, Processes and Databases tab: escurel-server and escurel-runner cards with PID, URL, binary, and lock file, above a table of config, DuckDB, WAL, and ledger files with sizes." />
  <figcaption>Runtime Details → Processes &amp; Databases: the running daemon and runner, and every machine-local file with its size and a <code>Reveal</code> action.</figcaption>
</figure>

<figure class="doc-shot">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="/images/ui/desktop-runtime-processes.png" />
    <source type="image/webp" srcset="/images/ui/walkthrough-runtime-workbench.webp" />
    <img src="/images/ui/walkthrough-runtime-workbench.gif" width="1040" height="664" loading="lazy" decoding="async" alt="Animated walkthrough of Escurel Desktop: Runtime Details processes, MCP tools and apps, server log, Search and Models, then Runs and Harnesses with the thread graph." />
  </picture>
  <figcaption>Runtime Details → Search &amp; Models → Runs &amp; Harnesses → Thread Graph.</figcaption>
</figure>

On headless Linux workstations, WSL, or SSH sessions without a display server, Escurel skips the GUI layer and runs `escurel-server --local` in the background alongside the CLI and `escurel ui`.

## Security Guardrails

### 1. `0600` Local Bearer Token

`escurel init` (or first-use plugin self-bootstrap) generates a random hex bearer token written atomically with mode `0600` at `ESCUREL_LOCAL_TOKEN_FILE` (default `<data_dir>/token`). The CLI, Escurel Desktop, and the VS Code extension (`escurel.auth.localTokenFile`) authenticate using this token. In `ESCUREL_MODE=server`, setting `ESCUREL_LOCAL_TOKEN_FILE` is refused at boot.

### 2. Loopback-Only Guard & Self-Healing Ports

Local mode binds to `127.0.0.1:8080` by default and refuses non-loopback addresses unless you explicitly pass `escurel init --allow-non-loopback` (or set `allow_non_loopback = true` under `[server]` in `config.toml`). If `8080` is already bound by another process, `escurel up` automatically picks the first free loopback port in `127.0.0.1:18420..=18499` (falling back to an ephemeral `127.0.0.1:0` port if the range is full). The opt-in Solo `escurel-runner` applies the same rule across `127.0.0.1:18520..=18599`. The VS Code extension also refuses to transmit `localTokenFile` to non-loopback URLs.

### 3. Provider API Keys Isolated in OS App Data

When enabling hosted embeddings (`gemini`, `openai`, `openrouter`), Escurel Desktop detects keys already in your environment (`GEMINI_API_KEY`, `OPENAI_API_KEY`, `OPENROUTER_API_KEY`) and proposes or saves explicit overrides atomically to `<data_dir>/secrets/<provider>.key` with mode `0600` on Unix. Key files are refused if they point inside `~/Escurel/` or any synced folder (symlink targets included). Configure them from the CLI via `escurel embedding set --provider <p> --api-key-file <path>`.

`escurel-server` itself reads `ESCUREL_GEMINI_API_KEY` / `GEMINI_API_KEY`, `ESCUREL_OPENAI_API_KEY` / `OPENAI_API_KEY`, `ESCUREL_OPENROUTER_API_KEY` / `OPENROUTER_API_KEY`, and the key-file variables `ESCUREL_EMBEDDING_GEMINI_API_KEY_FILE` and `ESCUREL_EMBEDDING_OPENAI_API_KEY_FILE`. Desktop's import scanner also recognises a few aliases such as `GOOGLE_API_KEY`; the server does not read those.

If a hosted key fails when the daemon boots, local mode degrades to `fts_only` instead of refusing to start and reports the reason in `components.embedding_diagnostic` on `/readyz`. See [Embeddings & Hybrid Search](/guides/embeddings-and-search/#when-a-hosted-key-fails-on-local-boot).

### 4. Single-Daemon `server.lock` & `server.lock.guard`

`escurel up` holds the OS advisory lock on `server.lock.guard` and writes `server.lock` atomically in OS app data so two daemons never contend over the same single-writer DuckDB database while `server.lock` stays readable on macOS, Linux, and Windows. `escurel status`, `escurel doctor`, and Escurel Desktop probe this lock using shared read locks to report running, stale, or stopped state accurately.

## Multi-Workspace HTTP & WebSocket Router

One local daemon serves every workspace declared in `config.toml` under `/w/<name>/`:

| Endpoint | Purpose |
|---|---|
| `GET /w/<name>/healthz` | Dependency-free liveness probe for workspace `<name>` |
| `GET /w/<name>/readyz` | Readiness, `components.embedding_provider`, `components.embedding_diagnostic` (only after a failed key probe), `notices`, and sync state in `watch.conflicts` / `peer_sync.conflicts` (with `watch_conflicts` / `peer_conflicts` notices) |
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

### Opt-In Solo Local Runner (`escurel runner`)

`escurel-runner` ships bundled alongside `escurel` and `escurel-server` but stays **off by default** so Solo remains lightweight. Enable it only when you want event-driven local runs via your installed agent CLIs:

```sh
# 1. Detect harnesses: claude, codex, gemini, agy, pi (detect-only), and the built-in echo
escurel runner detect

# 2. Start on a free loopback port in 127.0.0.1:18520..=18599 (writes runner.lock & runner.log in OS app data)
escurel runner up --harness claude

# 3. Inspect running state and detected harnesses, or stop cleanly
escurel runner status
escurel runner down
```

`claude`, `codex`, and `agy` run as local CLI processes. `gemini` runs in-process inside `escurel-runner` against the Gemini API and needs an API key. `pi` is reported but cannot be started, and `echo` is a built-in test harness that calls no model. Check the bundled build with `escurel-runner --version`.

Starting the local runner unlocks **Inbox & Events** and **Runs & Harnesses** in Escurel Desktop, **Run with Harness…** inside the Knowledge Explorer, and live run controls (**Pause Runner**, **Resume Runner**, **Cancel run**, **Retry**, **Steer**). **Inspector** in Solo mode is toggled separately under **Settings → Developer Inspector**, and **Chat** appears only when connected to a remote Team or Organisation gateway whose capabilities expose it.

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
