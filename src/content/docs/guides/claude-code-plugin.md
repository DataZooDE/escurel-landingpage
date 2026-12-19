---
title: Claude Code Plugin & Slash Commands
description: Install the official Escurel Claude Code plugin with 6 skills, 6 slash commands, and a dual-mode <8 KB MCP server for local or remote agent memory.
---

Escurel ships an official [Claude Code](https://claude.com/claude-code) plugin directly from the `DataZooDE/escurel` repository. It bundles **6 domain skills**, **6 slash commands**, and a **dual-mode `.mcp.json`** that connects seamlessly to both local workspaces and remote enterprise servers.

Install the [`escurel` binary](/start/install/) first so the plugin's stdio MCP bridge can launch cleanly.

## Install from the official marketplace

Inside Claude Code, run:

```text
/plugin marketplace add DataZooDE/escurel
/plugin install escurel@escurel
```

## Included skills (6)

Skills load automatically when your request matches the task:

| Skill | Covers |
|---|---|
| `escurel-setup` | Installing, `escurel init`, `up`/`down`/`status`/`doctor`, embedding presets, `connect`, `backup`/`restore` |
| `escurel-knowledge` | Token-efficient recall (`search` → `resolve` → `expand`), quoted YAML wikilinks, `base_sha256` CAS edits, provenance |
| `escurel-ingest` | `escurel ingest` (PDF/DOCX/PPTX/XLSX/MD/folders), `ingest_upload`, MIME inference |
| `escurel-modeling` | Authoring custom skills, typed `fields:`, `acl:`, `autonomy: review` drafts, `personal-kb` vs `project-memory` |
| `escurel-sync` | Named workspaces (`/w/<name>/mcp`), clean synced folders, ownerless OneDrive/Google Drive peer sync, conflict resolution |
| `escurel-operate` | `doctor`, `/readyz` notices & `retrieval_mode`, self-healing DuckDB, `--confirm-reembed`, server mode |

## Included slash commands (6)

| Command | Does |
|---|---|
| `/escurel:setup` | Guided local workspace setup, daemon startup (`escurel up`), and health check (`escurel doctor`) |
| `/escurel:remember` | Checks for duplicates via `search` and saves a typed note, decision, project, or person with quoted wikilinks |
| `/escurel:recall` | Runs targeted `search` + selective `expand`/`neighbours` and answers with `[[skill::slug]]` citations |
| `/escurel:ingest` | Ingests files or folders (`--recursive --fail-on-error`) into `document` and verifies searchability |
| `/escurel:sync-check` | Inspects workspaces, `/readyz`, sync status, and guides safe conflict resolution |
| `/escurel:diagnose` | Triages local or remote daemon, auth, retrieval mode, or index issues with concrete fix commands |

## Dual-mode `.mcp.json` (local & remote)

The plugin ships the following stdio MCP configuration in `plugins/escurel/.mcp.json`:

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

How it behaves in each mode:

- **Local mode (default, zero env vars):** `escurel mcp` reads your OS `config.toml`, loads the `0600` local bearer token, starts `escurel-server --local` on demand (`--autostart`), and routes to `/w/<active_workspace>/mcp?profile=personal` (10 tools, `< 8 KB`).
  - Switch workspaces with `ESCUREL_WORKSPACE=<name>` or `escurel workspace use <name>`.
  - Select a broader profile with `ESCUREL_MCP_TOOL_PROFILE=knowledge` (or `agent` / `full`).
- **Remote / team server:** Export `ESCUREL_SERVER=https://<gateway>` and `ESCUREL_TOKEN=<token>` before launching Claude Code (plus optional `ESCUREL_WORKSPACE=<name>` and `ESCUREL_MCP_TOOL_PROFILE`). `escurel mcp` detects the non-local target, skips `--autostart`, probes `/healthz`, and forwards authenticated JSON-RPC requests with `Authorization: Bearer $ESCUREL_TOKEN`.
- **Without the `escurel` CLI installed (remote HTTP only):**
  ```sh
  claude mcp add --transport http escurel https://<gateway>/mcp \
    --header "Authorization: Bearer $ESCUREL_TOKEN"
  ```

:::tip[Per-workspace MCP entries instead of the plugin]
If you prefer separate named entries like `escurel-personal` and `escurel-work` in `~/.claude.json` (or a repo-local `./.mcp.json`), use `escurel connect claude-code` — see [MCP & clients](/guides/mcp-and-clients/).
:::

## Privacy

The plugin collects and sends nothing by itself. Its MCP entry executes your local `escurel` binary and talks only to your loopback local daemon (default `http://127.0.0.1:8080`) or the remote `ESCUREL_SERVER` you explicitly configure, using your own local bearer token or `ESCUREL_TOKEN`.

## Local plugin development & verification

The plugin source lives in `plugins/escurel/` inside the `DataZooDE/escurel` repository. Load local changes directly in Claude Code:

```sh
claude --plugin-dir ./plugins/escurel
```

Run the mechanical verification script (checks manifests, frontmatter, CLI subcommands, MCP tool names, and relative documentation links against the repository):

```sh
bash scripts/test-plugin.sh
```

## Next steps

- Connect Claude Desktop, VS Code, Codex, or custom HTTP clients: [MCP & clients](/guides/mcp-and-clients/)
- Inspect every tool in `personal`, `knowledge`, `agent`, and `full`: [MCP tools reference](/reference/mcp-tools/)
