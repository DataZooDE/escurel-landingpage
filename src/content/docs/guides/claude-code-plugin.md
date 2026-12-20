---
title: Claude Code & Codex Plugins
description: "Install Escurel directly inside Claude Code or Codex with self-bootstrapping signed binaries, 6 skills, 6 slash commands, and a <8 KB dual-mode MCP."
---

Escurel ships official plugins for both **[Claude Code](https://claude.com/claude-code)** and **Codex (CLI & Desktop app)** directly from the `DataZooDE/escurel` repository. Each plugin requires **zero separate install**: on first use it self-bootstraps the signed GitHub Release binary with `SHA256SUMS` verification, auto-initializes `~/Escurel/personal`, starts the Tauri tray icon, and connects a **dual-mode `< 8 KB` MCP server** backed by **6 domain skills** and **6 slash commands**.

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

## What happens automatically on first use

Neither plugin requires you to pre-install Homebrew, WinGet, or Docker:

1. **Signed binary self-bootstrap:** Downloads the matching platform binary from [GitHub Releases](https://github.com/DataZooDE/escurel/releases), verifies its digest against signed `SHA256SUMS`, and caches it inside your OS app data directory.
2. **Clean workspace auto-init:** Creates `~/Escurel/personal/` seeded with the 5-skill `personal-kb` starter pack (containing **only** plain `.md` files and `blobs/`, zero hidden clutter) while keeping `config.toml`, your `0600` bearer token, `server.lock`, and `escurel.duckdb` inside OS app data.
3. **Tray companion launch:** Starts the local daemon and Tauri tray icon for quiet status visibility, workspace switching, and 1-click connectors to your other AI apps.

## Agent-native setup (`escurel-setup` / `/escurel:setup`)

Right after installing, tell Claude Code or Codex:

> **"Set up Escurel for me"** *(or run `/escurel:setup`)*

The `escurel-setup` skill runs a fast 3-question interview:

1. Detects existing cloud sync folders (**OneDrive, Google Drive, iCloud, Obsidian**) if you want multi-device sync.
2. Detects other installed AI clients (**Claude Desktop, Claude Code, Codex, VS Code**) and wires them to the same workspace.
3. Verifies health with `escurel doctor` and ingests your first folder so you can test search immediately.

## Included skills (6)

Skills load automatically when your request matches the task:

| Skill | Covers |
|---|---|
| `escurel-setup` | 3-question guided setup, cloud sync & AI client detection, `escurel init`, `up`/`down`/`status`/`doctor`, embedding presets, `connect`, `backup`/`restore` |
| `escurel-knowledge` | Token-efficient recall (`search` → `resolve` → `expand`), quoted YAML wikilinks, `base_sha256` CAS edits, provenance |
| `escurel-ingest` | `escurel ingest` (PDF/DOCX/PPTX/XLSX/MD/folders), `ingest_upload`, MIME inference |
| `escurel-modeling` | Authoring custom skills, typed `fields:`, `acl:`, `autonomy: review` drafts, `personal-kb` vs `project-memory` |
| `escurel-sync` | Named workspaces (`/w/<name>/mcp`), clean `~/Escurel` synced folders, OneDrive/Google Drive `PeerMirror`, conflict resolution |
| `escurel-operate` | `doctor`, `/readyz` notices & `retrieval_mode`, self-healing DuckDB, `--confirm-reembed`, server mode |

## Included slash commands (6)

| Command | Does |
|---|---|
| `/escurel:setup` | Runs the 3-question agent-native setup, detects sync folders and AI apps, verifies `escurel doctor`, and ingests your first folder |
| `/escurel:remember` | Checks for duplicates via `search` and saves a typed note, decision, project, or person with quoted wikilinks |
| `/escurel:recall` | Runs targeted `search` + selective `expand`/`neighbours` and answers with `[[skill::slug]]` citations |
| `/escurel:ingest` | Ingests files or folders (`--recursive --fail-on-error`) into `document` and verifies searchability |
| `/escurel:sync-check` | Inspects workspaces, `/readyz`, sync status, and guides safe conflict resolution |
| `/escurel:diagnose` | Triages local or remote daemon, auth, retrieval mode, or index issues with concrete fix commands |

## Dual-mode `.mcp.json` (Solo local, Hosted Cloud & Organisation server)

The plugin ships a stdio MCP configuration in `plugins/escurel/.mcp.json`:

```json
{
  "mcpServers": {
    "escurel": {
      "type": "stdio",
      "command": "escurel",
      "args": [
        "mcp",
        "--profile",
        "${ESCUREL_MCP_TOOL_PROFILE:-personal}",
        "--autostart"
      ]
    }
  }
}
```

How it behaves across tiers:

- **Solo local mode (default, zero env vars):** `escurel mcp` reads your OS `config.toml`, loads the `0600` local bearer token, starts `escurel-server --local` on demand (`--autostart`), and routes to `/w/<active_workspace>/mcp?profile=personal` (10 tools, `< 8 KB`).
  - Switch workspaces with `ESCUREL_WORKSPACE=<name>`, `escurel workspace use <name>`, or the Tray popover.
  - Select a broader profile with `ESCUREL_MCP_TOOL_PROFILE=knowledge` (or `agent` / `full`).
- **Team & Department ([Hosted Escurel Cloud](/deploy/hosted-team/)) or Organisation ([Self-Hosted Server](/deploy/server-mode/)):** Export `ESCUREL_SERVER=https://<gateway>` and `ESCUREL_TOKEN=<token>` before launching Claude Code or Codex (plus optional `ESCUREL_WORKSPACE=<name>` and `ESCUREL_MCP_TOOL_PROFILE`). `escurel mcp` detects the remote target, skips `--autostart`, probes `/healthz`, and forwards authenticated JSON-RPC requests with `Authorization: Bearer $ESCUREL_TOKEN`.
- **Direct remote HTTP MCP (no local binary):**
  ```sh
  claude mcp add --transport http escurel https://<gateway>/mcp \
    --header "Authorization: Bearer $ESCUREL_TOKEN"
  ```

:::tip[Per-workspace MCP entries instead of a single active workspace]
If you prefer separate named entries like `escurel-personal` and `escurel-work` in `~/.claude.json` (or a repo-local `./.mcp.json`), use `escurel connect claude-code` — see [Connect Claude Desktop, Codex, VS Code & MCP](/guides/mcp-and-clients/).
:::

## Privacy

The plugins collect and transmit nothing on their own. The MCP entry executes your locally verified `escurel` binary and talks only to your loopback local daemon (default `http://127.0.0.1:8080`) or the remote `ESCUREL_SERVER` you explicitly configure, using your own local `0600` bearer token or `ESCUREL_TOKEN`.

## Local plugin development & verification

The plugin source lives in `plugins/escurel/` inside `DataZooDE/escurel`. Load local changes directly in Claude Code:

```sh
claude --plugin-dir ./plugins/escurel
```

Run the mechanical verification script (checks manifests, frontmatter, CLI subcommands, MCP tool names, and relative documentation links against the repository):

```sh
bash scripts/test-plugin.sh
```

## Next steps

- Connect Claude Desktop (`escurel.mcpb`), VS Code, Cursor, or custom HTTP clients: [Connect Claude Desktop, Codex, VS Code & MCP](/guides/mcp-and-clients/)
- Inspect every tool in `personal`, `knowledge`, `agent`, and `full`: [MCP tools reference](/reference/mcp-tools/)
