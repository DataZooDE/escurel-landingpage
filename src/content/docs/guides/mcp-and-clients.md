---
title: Connect Claude Desktop, Codex, VS Code & MCP
description: "Connect Claude Desktop, Claude Code, Codex, VS Code, ChatGPT, and HTTP or stdio MCP clients using Escurel's 10-tool (<8 KB) to 110-tool profiles."
---

Escurel keeps every AI client's prompt budget compact: `escurel mcp`, `escurel connect`, and the official plugins request the **10-tool (`< 8 KB`) `personal` MCP profile** by default rather than exposing the full catalogue (110 tools on a server, 76 in Solo local mode), while bare HTTP `POST /mcp` obeys the server's `ESCUREL_MCP_TOOL_PROFILE` ceiling (`full` unless narrowed). Pair the compact profile with selective `search → resolve → expand` retrieval.

## Client Connection Decision Table

| Client / Goal | Recommended Method |
|---|---|
| **Claude Desktop** (zero-terminal local setup) | Install `escurel.mcpb` Desktop Extension |
| **Claude Desktop** (custom workspaces or existing CLI) | `escurel connect claude-desktop` or Escurel Desktop 1-click wiring |
| **Claude Code or Codex** (self-bootstrapping + 6 plugin skills) | Official marketplace plugin — see [Claude Code & Codex plugins](/guides/claude-code-plugin/) |
| **Claude Code** (per-workspace entries or repo `./.mcp.json`) | `escurel connect claude-code` |
| **VS Code or Cursor** (editing, diff review, sync conflicts) | `escurel connect vscode` (embedded `.vsix`) |
| **ChatGPT, GitHub Copilot, or custom HTTP client** | Direct HTTP MCP (`POST /w/<workspace>/mcp` or remote gateway URL) |
| **Any other local stdio MCP client** | Stdio bridge (`escurel mcp --profile personal --autostart`) |

## MCP Tool Profiles

| Profile | Tools | Schema Size | Included Tools | Best for |
|---|---|---|---|---|
| `personal` *(local default)* | **10** | **`< 8 KB`** | `list_skills`, `list_instances`, `search`, `resolve`, `expand`, `neighbours`, `update_page`, `delete_page`, `ingest_upload`, `provenance_ancestry` | Daily Claude Desktop, Claude Code, Codex, Solo & team recall |
| `knowledge` | **21** | Compact | `personal` + `fetch_blob`, `validate`, `capture_event`, `list_events`, `list_inbox`, `assign_event`, `query_instance`, `list_drafts`, `diff_draft`, `promote_draft`, `discard_draft` | Authoring, validation, inbox triage, draft review, stored queries |
| `agent` | **52** server / **49** Solo | Medium | All `agent`-scope tools (adds `create_draft`, changesets, branches, Loro CRDT sessions, chat, runs) | Background/autonomous agents under owner approval |
| `full` *(server default)* | **110** server / **76** Solo | Full | 52 `agent` + 58 `admin` tools on a server; 49 + 27 in Solo (admin-role gated when auth is enabled) | Platform operators & CI pipelines |

In Solo local mode (`ESCUREL_MODE=local`), the daemon excludes 34 cloud and multi-tenant tools from both `tools/list` and `tools/call`; calling one returns JSON-RPC `-32001` with `data.code = "local_mode_restricted"`. Escurel Desktop shows the resulting counts live under **Runtime Details → MCP Tools & Apps**:

<figure class="doc-shot">
  <img src="/images/ui/desktop-runtime-tools.png" width="1220" height="780" loading="lazy" decoding="async" alt="Escurel Desktop Runtime Details, MCP Tools and Apps tab: two active MCP endpoints, seven ui:// MCP Apps, and the tool table filtered to Personal (10) of 76 tools." />
  <figcaption>Runtime Details → MCP Tools &amp; Apps in Solo mode: <code>Personal (10)</code>, <code>Knowledge (21)</code>, and <code>All (76)</code> filters above the tool table, plus all 7 embedded <code>ui://</code> MCP Apps.</figcaption>
</figure>

### Non-Widening Profile Enforcement

Profiles are **strictly non-widening**. A client sending `?profile=full` (or header `X-Escurel-Profile: full`) against a server capped at `ESCUREL_MCP_TOOL_PROFILE=personal` stays capped at `personal`. Requesting a narrower profile (such as `?profile=personal` against a `knowledge` server) succeeds.

See exact schemas and parameters in [MCP Tool Profiles & Reference](/reference/mcp-tools/).

## One-Click Wiring in Escurel Desktop

If Escurel Desktop is installed, its **AI Clients** view writes the same configuration as the `escurel connect` commands below. Each card shows whether the client is installed and connected, and **Technical details** expands to what is written.

<figure class="doc-shot">
  <img src="/images/ui/desktop-ai-clients.png" width="1220" height="780" loading="lazy" decoding="async" alt="Escurel Desktop AI Clients view with cards for Claude Desktop, Claude Code, Codex, and VS Code, each with Installed or Connected status and a Connect or Reconnect button." />
  <figcaption>AI Clients: one card per client. Here Claude Code and VS Code are connected; Claude Desktop and Codex are installed but not yet configured.</figcaption>
</figure>

See [Escurel Desktop UI & Visual Tour](/guides/desktop-ui/) for the other views.

## Claude Desktop (`escurel.mcpb` or CLI)

### Option 1 — Desktop Extension (`escurel.mcpb`)

1. Download `escurel.mcpb` from [GitHub Releases](https://github.com/DataZooDE/escurel/releases).
2. Double-click `escurel.mcpb` or drag it into **Settings → Extensions** inside Claude Desktop.
3. Confirm your workspace folder in Claude Desktop's native Folder Picker (defaults to `~/Escurel`).

`escurel.mcpb` runs on Claude Desktop's extension runtime with no terminal steps and immediately exposes the 10-tool `personal` profile.

### Option 2 — Escurel Desktop or CLI Wiring (`escurel connect claude-desktop`)

If you already installed Escurel Desktop or the CLI and want per-workspace bindings or a custom config path, use the 1-click connector in **Escurel Desktop** or run:

```sh
escurel connect claude-desktop                       # backs up & merges into claude_desktop_config.json
escurel --workspace work connect claude-desktop --profile personal
escurel connect claude-desktop --dry-run
```

`escurel connect claude-desktop` locates `claude_desktop_config.json` on macOS, Windows, and Linux, creates a `.bak` backup before writing, and registers `escurel mcp --profile personal --autostart`. Pass `--config-path <path>` to target a custom file.

## Claude Code & Codex

For the official self-bootstrapping plugins (`SHA256SUMS` checksum verification, `escurel-launcher`, 6 plugin skills, 6 slash commands, and `escurel-setup`), follow the install commands in [Claude Code & Codex Plugins](/guides/claude-code-plugin/).

If you prefer separate named MCP entries per workspace (`escurel-personal`, `escurel-work`) in `~/.claude.json` or a repository-local `./.mcp.json` invoking `escurel mcp` directly, run `escurel connect claude-code` (or use Escurel Desktop):

```sh
escurel connect claude-code                          # user scope (~/.claude.json), personal profile
escurel connect claude-code --scope project          # writes ./.mcp.json + project escurel-kb skill
escurel --workspace work connect claude-code --profile knowledge
escurel connect claude-code --dry-run                # preview without editing files
```

Pass `--no-skill` to omit writing the companion `escurel-kb` `SKILL.md` snippet.

## VS Code & Cursor (Embedded `.vsix`)

Release builds of `escurel` embed the matching VS Code extension `.vsix` inside the binary, so installation works offline via **Escurel Desktop** or the CLI:

```sh
escurel connect vscode                               # installs embedded .vsix + writes user settings.json
escurel connect vscode --code-bin cursor             # or code-insiders / custom editor CLI path
escurel connect vscode --dry-run
```

Optional overrides: `--vsix <path>` (explicit extension package) and `--settings-path <path>`.

What `escurel connect vscode` writes into your editor's **user** `settings.json`:

- `escurel.gatewayUrl` targeting your local daemon (`http://127.0.0.1:8080/w/<workspace>`) or remote `--server` URL.
- `escurel.auth.localTokenFile` **only** for loopback targets (`127.0.0.1`, `localhost`, `[::1]`). Remote [Hosted Escurel Cloud](/deploy/hosted-team/) or [Organisation server](/deploy/server-mode/) targets omit and remove `localTokenFile` so local bearer tokens never leave localhost.

See [Escurel Desktop, VS Code Extension & TUI](/deploy/vscode-and-tui/) for editing, approval diffs, and sync conflict triage inside VS Code.

## ChatGPT, GitHub Copilot & Generic MCP Clients

ChatGPT and GitHub Copilot do not ship Escurel-native marketplace plugins. Connect them through Escurel's standard **HTTP MCP** or **stdio MCP** interfaces instead:

- **ChatGPT (remote MCP connector):** Point ChatGPT's custom MCP connector at a reachable HTTPS gateway (`POST https://<gateway>/mcp?profile=personal` on Hosted Escurel Cloud or a self-hosted server) with OIDC or bearer authentication. Local loopback URLs (`127.0.0.1`) are not reachable from cloud-hosted ChatGPT.
- **GitHub Copilot & MCP-capable IDEs (Cursor, Windsurf, Zed):** Configure either the local stdio bridge (`escurel mcp`) or direct HTTP MCP against `http://127.0.0.1:8080/w/<workspace>/mcp?profile=personal`.

### Stdio Bridge (`escurel mcp`)

`escurel mcp` speaks concurrent JSON-RPC 2.0 over `stdin`/`stdout` (diagnostics go strictly to `stderr`):

```sh
escurel mcp --profile personal --autostart
escurel --workspace work mcp --profile knowledge --no-autostart
```

| Flag | Purpose |
|---|---|
| `--profile <personal\|knowledge\|agent\|full>` | Tool profile requested from the gateway (default: `personal`). |
| `--autostart` / `--no-autostart` | Start `escurel-server --local` on demand if stopped (enabled by default for local targets; skipped for remote `ESCUREL_SERVER`). |
| `--auto-init` | Initialize the default workspace and local config first if none exists yet (passed by the Claude Code & Codex plugins). |
| `--server-bin <path>` | Override path to `escurel-server` (env: `ESCUREL_SERVER_BIN`). |

### Direct HTTP MCP

Any HTTP-capable MCP client can call the gateway endpoint directly:

```text
POST http://127.0.0.1:8080/w/<workspace>/mcp?profile=personal
Authorization: Bearer <token>
```

If port `8080` was occupied when the local daemon started, check `escurel status` or **Escurel Desktop → Runtime Details** for the active loopback port (`127.0.0.1:18420..=18499`).

Against [Hosted Escurel Cloud](/deploy/hosted-team/) or [Organisation self-hosted servers](/deploy/server-mode/), call `POST https://<gateway>/mcp?profile=<profile>` with your OIDC or scoped agent bearer token.

## MCP Apps (`ui://`, SEP-1865)

`escurel-server` embeds **7 offline single-file HTML MCP App views** (`explorer`, `page`, `skill`, `review`, `inspector`, `run`, `inbox`) built from the shared Lit UI kit (`packages/escurel-ui`) and served via MCP `resources/list` and `resources/read` with MIME type `text/html;profile=mcp-app` (extension `io.modelcontextprotocol/ui`).

- Every view ships with a strict offline CSP (`connectDomains: []`, `resourceDomains: []`) — zero external network or asset domains.
- Tool discovery under `?profile=personal` remains unaffected: **10 tools, strictly `< 8 KB` (`< 8192` bytes)**.
- See the full `ui://escurel/*.html` URI table and tool mappings in [MCP Tool Profiles & Reference](/reference/mcp-tools/#mcp-apps-ui-sep-1865).

## Next Steps

- Install the official plugins and 6 plugin skills: [Claude Code & Codex Plugins](/guides/claude-code-plugin/)
- Sync personal workspaces across multiple machines: [Workspaces & Solo Multi-Device Sync](/guides/workspaces-and-sync/)
- Explore every CLI command and flag: [CLI Command Reference](/reference/cli/)
