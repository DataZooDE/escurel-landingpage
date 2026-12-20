---
title: Connect Claude Desktop, Codex, VS Code & MCP
description: "Connect Claude Desktop via escurel.mcpb, Claude Code, Codex, VS Code, or custom MCP clients with Escurel's <8 KB personal, knowledge, or agent profiles."
---

Escurel keeps every AI harness's context window lean: instead of stuffing 60+ tool schemas into every prompt, it defaults to the **10-tool (`< 8 KB`) `personal` MCP profile** and encourages targeted `search → resolve → expand` retrieval across Claude Desktop, Claude Code, Codex, ChatGPT, VS Code, and custom clients.

## MCP tool profiles

| Profile | Tools | Schema size | Included tools | Best for |
|---|---|---|---|---|
| `personal` *(default)* | **10** | **`< 8 KB`** | `list_skills`, `list_instances`, `search`, `resolve`, `expand`, `neighbours`, `update_page`, `delete_page`, `ingest_upload`, `provenance_ancestry` | Daily Claude Desktop, Claude Code, Codex, Solo & team recall |
| `knowledge` | **15** | Compact | `personal` + `fetch_blob`, `validate`, `capture_event`, `list_events`, `query_instance` | Authoring, validation, inbox events, stored queries |
| `agent` | All non-admin | Medium | Adds drafts (`create_draft`), sessions, chat, and run tools | Background/autonomous agents under owner approval |
| `full` | All (60+) | Full | Includes admin and operator tools (admin-role gated when auth is enabled) | Platform operators & CI pipelines |

### Non-widening profile enforcement

Profiles are **strictly non-widening**. A client passing `?profile=full` (or the `X-Escurel-Profile: full` header) against a server started with `ESCUREL_MCP_TOOL_PROFILE=personal` remains capped at `personal`. Requesting a narrower profile (for example `?profile=personal` against a `knowledge` server) succeeds.

See full tool schemas and parameters in the [MCP tools reference](/reference/mcp-tools/).

## Claude Desktop (1-click `escurel.mcpb` or CLI)

### Option 1 — 1-click Desktop Extension (`escurel.mcpb`, recommended)

1. Download **`escurel.mcpb`** from [GitHub Releases](https://github.com/DataZooDE/escurel/releases).
2. Double-click `escurel.mcpb` or drag it into **Settings → Extensions** inside Claude Desktop.
3. Choose your folder in the native Folder Picker (defaults to `~/Escurel`).

`escurel.mcpb` runs on Claude Desktop's built-in runtime with zero terminal steps, then lets you ask Claude *"Set up Escurel for me"* to detect your cloud sync folders and ingest your first files.

### Option 2 — Tray App or CLI wiring (`escurel connect claude-desktop`)

If you already installed Escurel Desktop & CLI and want per-workspace bindings or custom config paths, use the 1-click connector in the **Escurel Tray popover** or run:

```sh
escurel connect claude-desktop                       # backs up & merges into claude_desktop_config.json
escurel --workspace work connect claude-desktop --profile personal
escurel connect claude-desktop --dry-run
```

`escurel connect claude-desktop` locates `claude_desktop_config.json` on macOS, Windows, and Linux, writes a `.bak` backup before editing, and registers `escurel mcp --profile personal --autostart`. Pass `--config-path <path>` for a custom file location.

## Claude Code

For zero-separate-install setup with self-bootstrapping signed binaries, 6 skills, and 6 slash commands, install the official plugin inside Claude Code:

```text
/plugin marketplace add DataZooDE/escurel
/plugin install escurel@escurel
```

See the [Claude Code & Codex plugins guide](/guides/claude-code-plugin/) for full details.

Prefer separate named MCP entries per workspace (`escurel-personal`, `escurel-work`) or a repository-scoped `./.mcp.json`? Use `escurel connect claude-code` (or 1-click connect from the Tray app):

```sh
escurel connect claude-code                          # user scope (~/.claude.json), personal profile
escurel connect claude-code --scope project          # writes ./.mcp.json + project escurel-kb skill
escurel --workspace work connect claude-code --profile knowledge
escurel connect claude-code --dry-run                # preview without editing files
```

Pass `--no-skill` to skip writing the companion `escurel-kb` skill snippet (`SKILL.md`).

## Codex (CLI & Desktop app)

Install the official self-bootstrapping Escurel plugin in Codex:

```sh
codex plugin marketplace add DataZooDE/escurel
codex plugin add escurel
```

First use verifies the signed GitHub Release binary via `SHA256SUMS`, auto-initializes `~/Escurel/personal`, starts the Tauri tray icon, and registers the `< 8 KB` dual-mode MCP server plus `escurel-setup`. You can also wire Codex manually via the Tray popover or the `escurel mcp` stdio bridge below.

## VS Code (embedded `.vsix`)

Release builds of `escurel` embed the matching VS Code extension `.vsix` directly inside the binary, so installation works completely offline — trigger it in 1 click from the Tray popover or via CLI:

```sh
escurel connect vscode                               # installs embedded .vsix + configures settings.json
escurel connect vscode --code-bin cursor             # or code-insiders / custom editor CLI path
escurel connect vscode --dry-run
```

Optional overrides: `--vsix <path>` (use an explicit package) and `--settings-path <path>`.

What `escurel connect vscode` writes into your VS Code **user** `settings.json`:

- `escurel.gatewayUrl` pointing at your local daemon (`http://127.0.0.1:8080/w/<workspace>`) or remote `--server` URL.
- `escurel.auth.localTokenFile` **only** when targeting loopback (`127.0.0.1`, `localhost`, or `[::1]`) — remote Hosted Cloud or Organisation targets omit and remove `localTokenFile` so local bearer tokens never leave localhost.

See [Desktop Tray, VS Code Extension & TUI](/deploy/vscode-and-tui/) for workspace switching, owner-approval diff review, and sync conflict resolution inside the editor.

## Cursor, ChatGPT & any other MCP client

### Stdio bridge (`escurel mcp`)

`escurel mcp` speaks concurrent JSON-RPC 2.0 over `stdin`/`stdout` (diagnostics go strictly to `stderr`):

```sh
escurel mcp --profile personal --autostart
escurel --workspace work mcp --profile knowledge --no-autostart
```

| Flag | Purpose |
|---|---|
| `--profile <personal\|knowledge\|agent\|full>` | Tool profile requested from the gateway (default: `personal`). |
| `--autostart` / `--no-autostart` | Automatically start `escurel-server --local` if stopped (default: enabled for local targets, skipped for remote `ESCUREL_SERVER`). |
| `--server-bin <path>` | Override path to `escurel-server` (env: `ESCUREL_SERVER_BIN`). |

### Direct HTTP MCP

Any HTTP-capable MCP client (including remote ChatGPT connectors and custom agents) can call the gateway endpoint directly:

```text
POST http://127.0.0.1:8080/w/<workspace>/mcp?profile=personal
Authorization: Bearer <token>
```

On [Hosted Escurel Cloud](/deploy/hosted-team/) or [Organisation self-hosted servers](/deploy/server-mode/), call `POST https://<gateway>/mcp?profile=<profile>` with your OIDC or scoped agent bearer token.

## Next steps

- Sync your personal workspaces cleanly across laptops: [Workspaces & Solo multi-device sync](/guides/workspaces-and-sync/)
- Explore every CLI command and flag: [CLI reference](/reference/cli/)
