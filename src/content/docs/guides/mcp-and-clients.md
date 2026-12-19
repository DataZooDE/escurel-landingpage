---
title: Connect Claude Desktop, VS Code & MCP Clients
description: Configure Escurel's <8 KB MCP memory server for Claude Code, Claude Desktop, VS Code, and Codex with non-widening personal, knowledge, or agent profiles.
---

Escurel keeps your AI assistant's context window lean: instead of stuffing 60+ tool schemas into every prompt, it defaults to the **10-tool (`< 8 KB`) `personal` MCP profile** and encourages targeted `search → resolve → expand` retrieval.

## MCP tool profiles

| Profile | Tools | Schema size | Included tools | Best for |
|---|---|---|---|---|
| `personal` *(default)* | **10** | **`< 8 KB`** | `list_skills`, `list_instances`, `search`, `resolve`, `expand`, `neighbours`, `update_page`, `delete_page`, `ingest_upload`, `provenance_ancestry` | Daily Claude Code, Claude Desktop, solo & team recall |
| `knowledge` | **15** | Compact | `personal` + `fetch_blob`, `validate`, `capture_event`, `list_events`, `query_instance` | Authoring, validation, inbox events, stored queries |
| `agent` | All non-admin | Medium | Adds drafts (`create_draft`), sessions, chat, and run tools | Background/autonomous agents under human review |
| `full` | All (60+) | Full | Includes admin and operator tools (admin-role gated when auth is enabled) | Platform operators & CI pipelines |

### Non-widening profile enforcement

Profiles are **strictly non-widening**. A client passing `?profile=full` (or the `X-Escurel-Profile: full` header) against a server started with `ESCUREL_MCP_TOOL_PROFILE=personal` remains capped at `personal`. Requesting a narrower profile (for example `?profile=personal` against a `knowledge` server) succeeds.

See the full schema and parameter breakdown in the [MCP tools reference](/reference/mcp-tools/).

## Claude Code (`escurel connect claude-code`)

For the full marketplace experience (6 skills, 6 slash commands, dual-mode `.mcp.json`), see the [Claude Code plugin guide](/guides/claude-code-plugin/).

If you instead want separate named MCP entries per workspace (`escurel-personal`, `escurel-work`) or a project-scoped `./.mcp.json`:

```sh
escurel connect claude-code                          # user scope (~/.claude.json), personal profile
escurel connect claude-code --scope project          # writes ./.mcp.json + project escurel-kb skill
escurel --workspace work connect claude-code --profile knowledge
escurel connect claude-code --dry-run                # preview without editing files
```

Pass `--no-skill` to skip writing the companion `escurel-kb` skill snippet (`SKILL.md`).

## Claude Desktop

```sh
escurel connect claude-desktop                       # backs up & merges into claude_desktop_config.json
escurel --workspace work connect claude-desktop --profile personal
escurel connect claude-desktop --dry-run
```

`escurel connect claude-desktop` locates `claude_desktop_config.json` on macOS, Windows, and Linux, creates a `.bak` backup before editing, and registers `escurel mcp --profile personal --autostart` so Claude Desktop boots `escurel-server --local` transparently on the first tool call. Pass `--config-path <path>` to target a custom config file.

## VS Code (embedded `.vsix`)

Release builds of `escurel` embed the matching VS Code extension `.vsix` directly inside the binary, so installation works completely offline:

```sh
escurel connect vscode                               # installs embedded .vsix + configures settings.json
escurel connect vscode --code-bin cursor             # or code-insiders / custom editor CLI path
escurel connect vscode --dry-run
```

Optional overrides: `--vsix <path>` (use an explicit package) and `--settings-path <path>`.

What `escurel connect vscode` writes into your VS Code **user** `settings.json`:

- `escurel.gatewayUrl` pointing at your local daemon (`http://127.0.0.1:8080/w/<workspace>`) or remote `--server` URL.
- `escurel.auth.localTokenFile` **only** when targeting loopback (`127.0.0.1`, `localhost`, or `[::1]`) — remote targets omit and remove `localTokenFile` so local bearer tokens never leave localhost.

See [VS Code & TUI](/deploy/vscode-and-tui/) for workspace switching, draft review, and sync conflict resolution inside the editor.

## Codex, Cursor, and any other MCP client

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

Any HTTP-capable MCP client can call the workspace endpoint directly:

```text
POST http://127.0.0.1:8080/w/<workspace>/mcp?profile=personal
Authorization: Bearer <token>
```

On single-tenant enterprise servers (`ESCUREL_MODE=server`), use `POST https://<gateway>/mcp?profile=<profile>` with your OIDC or scoped agent bearer token.

## Next steps

- Isolate personal, work, and team knowledge bases on one daemon: [Workspaces & sync](/guides/workspaces-and-sync/)
- Explore every CLI command and flag: [CLI reference](/reference/cli/)
