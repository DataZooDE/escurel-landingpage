---
title: Claude Code & Codex Plugins
description: "Install Escurel in Claude Code or Codex with self-bootstrapping verified binaries, 6 plugin skills, 6 slash commands, and a <8 KB dual-mode MCP server."
---

Escurel ships official plugins for [Claude Code](https://claude.com/claude-code) and Codex (CLI & Desktop app) directly from the `DataZooDE/escurel` repository. Neither plugin requires a separate install: on first use, the bundled launcher downloads the matching release binary, verifies `SHA256SUMS`, initializes `~/Escurel/personal/`, starts the local daemon (and opens **Escurel Desktop** if it is already installed), and exposes the `< 8 KB` 10-tool `personal` MCP profile.

:::note[Terminology: Plugin skills vs Escurel skills]
**Plugin skills** are `SKILL.md` agent instructions bundled inside the Claude Code / Codex plugin that teach your AI client how to call Escurel. **Escurel skills** (`kind: skill` Markdown files under `markdown/skills/`) are the typed schemas that define entities inside your knowledge base.
:::

## Install inside Claude Code

Inside Claude Code, run:

```text
/plugin marketplace add DataZooDE/escurel
/plugin install escurel@escurel
```

## Install inside Codex (CLI & Desktop app)

In Codex CLI or the Codex Desktop app, run:

```sh
codex plugin marketplace add DataZooDE/escurel
codex plugin add escurel
```

## Self-bootstrapping on first use

Neither plugin requires Homebrew, WinGet, or Docker ahead of time:

1. **Verified binary download:** The cross-platform launcher (`${CLAUDE_PLUGIN_ROOT}/bin/escurel-launcher`) downloads the matching platform binary from [GitHub Releases](https://github.com/DataZooDE/escurel/releases), verifies its digest against `SHA256SUMS`, and caches it inside your OS app-data directory.
2. **Workspace auto-initialization:** Creates `~/Escurel/personal/` seeded with the 5-skill `personal-kb` pack (containing only plain `.md` files and `blobs/`), while storing `config.toml` in your OS config directory and your `0600` bearer token, `server.lock`, and `escurel.duckdb` in OS app data (see [Solo Local Mode](/deploy/local-mode/) for per-platform paths).
3. **Daemon start:** Launches the local daemon (`escurel-server --local`). If [Escurel Desktop](/guides/desktop-ui/) is already installed and a display is available, it opens too, for menu-bar status, workspace switching, and 1-click connectors to your other AI clients. The plugin does not install Desktop.

To verify a cached release binary manually at any time, download `SHA256SUMS` from the release page and run `sha256sum -c SHA256SUMS --ignore-missing` (or `shasum -a 256 -c SHA256SUMS` on macOS).

## Agent-native setup (`escurel-setup` / `/escurel:setup`)

After installing the plugin, tell Claude Code or Codex:

> **"Set up Escurel for me"** *(or run `/escurel:setup`)*

The `escurel-setup` plugin skill runs a 3-step setup check:

1. Detects existing cloud sync folders (OneDrive, Google Drive, iCloud, Obsidian) if you want multi-device sync.
2. Detects other installed AI clients (Claude Desktop, Claude Code, Codex, VS Code) and wires them to the same workspace.
3. Checks daemon health with `escurel doctor` and ingests a sample folder so you can verify search immediately.

## Bundled plugin skills (6)

These `SKILL.md` plugin skills load automatically when your prompt matches the task:

| Plugin Skill (`SKILL.md`) | Covers |
|---|---|
| `escurel-setup` | 3-step setup check, cloud sync & AI client detection, `escurel init`, `up`/`down`/`status`/`doctor`, embedding presets, `connect`, `backup`/`restore` |
| `escurel-knowledge` | Token-efficient recall (`search` → `resolve` → `expand`), quoted YAML wikilinks, `base_sha256` CAS edits, provenance |
| `escurel-ingest` | `escurel ingest` (PDF/DOCX/PPTX/XLSX/MD/folders), `ingest_upload`, MIME inference |
| `escurel-modeling` | Authoring custom Escurel skills (`kind: skill`), typed `fields:`, `acl:`, `autonomy: review` drafts, `personal-kb` vs `project-memory` |
| `escurel-sync` | Named workspaces (`/w/<name>/mcp`), `~/Escurel` synced folders, OneDrive/Google Drive `PeerMirror`, conflict triage |
| `escurel-operate` | `doctor`, `/readyz` notices & `retrieval_mode`, self-healing DuckDB, `--confirm-reembed`, server mode |

## Bundled slash commands (6)

| Command | Action |
|---|---|
| `/escurel:setup` | Runs the 3-step setup check, detects sync folders and AI clients, runs `escurel doctor`, and ingests a first folder |
| `/escurel:remember` | Checks for duplicates via `search` and saves a typed note, decision, project, or person with quoted wikilinks |
| `/escurel:recall` | Runs targeted `search` + selective `expand`/`neighbours` and answers with `[[skill::slug]]` citations |
| `/escurel:ingest` | Ingests files or folders (`--recursive --fail-on-error`) into `document` and verifies searchability |
| `/escurel:sync-check` | Inspects workspaces, `/readyz`, sync status, and walks through conflict resolution |
| `/escurel:diagnose` | Triages local or remote daemon, auth, retrieval mode, or index errors with concrete fix commands |

## Dual-mode `.mcp.json` (Plugin Launcher vs Direct CLI Wiring)

The plugin ships a stdio MCP entry in `plugins/escurel/.mcp.json` that invokes the bundled launcher rather than assuming `escurel` is already on `PATH`:

```json
{
  "mcpServers": {
    "escurel": {
      "type": "stdio",
      "command": "${CLAUDE_PLUGIN_ROOT}/bin/escurel-launcher",
      "args": ["mcp", "--autostart", "--auto-init"]
    }
  }
}
```

How this differs from direct CLI wiring and how it adapts across tiers:

- **Plugin launcher (`escurel-launcher`):** Ensures a verified `escurel` binary is cached in OS app data, then execs `escurel mcp --autostart --auto-init`. `escurel mcp` reads `ESCUREL_MCP_TOOL_PROFILE` itself and defaults to `personal`.
- **Direct CLI wiring (`escurel connect claude-code`):** If you already installed the `escurel` CLI and want separate per-workspace entries (`escurel-personal`, `escurel-work`) in `~/.claude.json` or a repo-local `./.mcp.json`, direct wiring calls `escurel mcp` directly without the launcher wrapper. See [Connect Claude Desktop, Codex, VS Code & MCP](/guides/mcp-and-clients/).
- **Solo local mode (default, no env vars):** Reads your OS `config.toml`, loads the `0600` local bearer token, starts `escurel-server --local` on demand, and routes to `/w/<active_workspace>/mcp?profile=personal` (10 tools, `< 8 KB`).
  - Switch workspaces with `ESCUREL_WORKSPACE=<name>`, `escurel workspace use <name>`, or Escurel Desktop.
  - Widen the requested profile via `ESCUREL_MCP_TOOL_PROFILE` (`personal`: 10 tools, `knowledge`: 21 tools, `agent`: 49 Solo / 52 server, `full`: 76 Solo / 110 server).
- **Hosted Escurel Cloud or Organisation Server:** Export `ESCUREL_SERVER=https://<gateway>` and `ESCUREL_TOKEN=<token>` before launching Claude Code or Codex (plus optional `ESCUREL_WORKSPACE` and `ESCUREL_MCP_TOOL_PROFILE`). `escurel mcp` detects the remote URL, skips `--autostart`, probes `/healthz`, and forwards JSON-RPC requests with `Authorization: Bearer $ESCUREL_TOKEN`.
- **Direct remote HTTP MCP in Claude Code (no local binary):** Register a remote gateway directly via the Claude Code CLI (`claude mcp add`; for other HTTP MCP clients, see [Connect Claude Desktop, Codex, VS Code & MCP](/guides/mcp-and-clients/)):
  ```sh
  claude mcp add --transport http escurel https://<gateway>/mcp \
    --header "Authorization: Bearer $ESCUREL_TOKEN"
  ```

## Privacy

The plugins collect no telemetry. The launcher executes your locally verified `escurel` binary and communicates only with your loopback daemon (default `http://127.0.0.1:8080`) or the remote `ESCUREL_SERVER` you explicitly configure, authenticating with your local `0600` token or `ESCUREL_TOKEN`.

## Local plugin development & verification

Plugin sources live under `plugins/escurel/` in `DataZooDE/escurel`. Load local edits in Claude Code:

```sh
claude --plugin-dir ./plugins/escurel
```

Run the repository verification script (validates manifests, frontmatter, CLI subcommands, MCP tool names, and relative doc links):

```sh
bash scripts/test-plugin.sh
```

## Next steps

- Wire Claude Desktop (`escurel.mcpb`), VS Code, ChatGPT, or custom MCP clients: [Connect Claude Desktop, Codex, VS Code & MCP](/guides/mcp-and-clients/)
- Inspect all tool definitions across `personal` (10), `knowledge` (21), `agent` (49 Solo / 52 server), and `full` (76 Solo / 110 server): [MCP tools reference](/reference/mcp-tools/)
