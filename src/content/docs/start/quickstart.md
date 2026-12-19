---
title: 3-Minute Local Quickstart
description: Launch a local Markdown knowledge base for Claude in 3 minutes — zero Docker, free offline BM25 search, and a <8 KB 10-tool MCP memory server.
---

This walkthrough gets a persistent, searchable Markdown knowledge base running locally on macOS, Windows, or Linux in under three minutes — with **zero Docker**, **zero server boilerplate**, and **zero API key required** (free offline BM25 full-text search works out of the box).

If you haven't installed the binary yet, see [Install Escurel](/start/install/).

## 1. Initialize your first workspace

```sh
escurel init --pack personal-kb
```

This creates:

- **OS-local configuration (`config.toml`)** and a **`0600` local bearer token** (`token`):
  - **Linux:** `~/.config/escurel/config.toml` and `~/.local/share/escurel/`
  - **macOS:** `~/Library/Application Support/escurel/`
  - **Windows:** `%APPDATA%\escurel\config.toml` and `%LOCALAPPDATA%\escurel\`
- **A `personal` workspace** seeded with the 5-skill [`personal-kb`](/model/personal-kb/) pack (`note`, `project`, `decision`, `person`, and `document`).

Useful optional flags on `escurel init`:

| Flag | Purpose |
|---|---|
| `--workspace <name>` | Choose a custom workspace name (default: `personal`). |
| `--pack project-memory` | Seed the 15-skill data-science provenance pack instead of `personal-kb`. |
| `--provider gemini\|openai\|openrouter` | Enable hosted semantic embeddings right away (default: `zero` = `$0` offline BM25). |
| `--sync-dir <path>` | Store canonical `markdown/` and `blobs/` inside OneDrive, Google Drive Desktop, Dropbox, or an Obsidian vault. |
| `--listen <host:port>` | Override the default loopback bind (`127.0.0.1:8080`). |

## 2. Start the local daemon and verify health

```sh
escurel up
escurel status --format table
escurel doctor --format table
```

- `escurel up` launches `escurel-server --local` on loopback (`127.0.0.1:8080`), routes every workspace under `/w/<name>/mcp`, and writes a PID lock (`server.lock`) in your OS-local data directory.
- `escurel doctor` checks binary resolution, `config.toml` validity, `0600` token permissions, `/readyz` health, active retrieval mode (`fts_only` vs `hybrid`), and any sync conflict files.
- Stop cleanly anytime with `escurel down` (add `--force` only if a wedged process ignores graceful loopback `POST /shutdown`).

## 3. Connect your AI client or editor

Escurel defaults to the compact **10-tool (`< 8 KB`) `personal` MCP profile** so tool schemas do not crowd your context window.

```sh
# Option A: Official Claude Code plugin (recommended — inside Claude Code)
/plugin marketplace add DataZooDE/escurel
/plugin install escurel@escurel

# Option B: Direct CLI wiring for Claude Code, Claude Desktop, or VS Code
escurel connect claude-code        # writes ~/.claude.json (or ./.mcp.json with --scope project)
escurel connect claude-desktop     # backs up & merges into claude_desktop_config.json
escurel connect vscode             # installs the embedded .vsix offline & writes settings.json
```

All `connect` subcommands accept `--dry-run` to preview changes first. See [Claude Code plugin](/guides/claude-code-plugin/) and [MCP & clients](/guides/mcp-and-clients/) for full options.

## 4. Ingest documents and folders

Drop plain `.md` files directly into your workspace's `markdown/` folder (or `--sync-dir`) and the native folder watcher indexes them automatically. For PDF, DOCX, PPTX, XLSX, Markdown, and text trees, run `escurel ingest`:

```sh
# Single file (MIME type inferred automatically from extension)
escurel ingest ./reports/q4-review.pdf

# Whole folders recursively
escurel ingest ./notes/ ./specs/ --recursive

# Script / CI mode: exit non-zero if any file fails
escurel ingest ./docs/ --recursive --fail-on-error
```

Originals stay intact inside `blobs/`, while extracted chunks are indexed as searchable `document`-backend instances.

## 5. Search, resolve, and expand

The `escurel` CLI emits JSON by default for scripts and agents; pass `--format table` for human output.

```sh
escurel search "renewal pricing" --k 5 --format table
escurel resolve '[[project::atlas-kb]]'
escurel page expand markdown/instances/project/atlas-kb.md
```

## 6. Browse interactively in the TUI

```sh
escurel ui
```

`escurel ui` opens an interactive k9s-style terminal browser: drill down through skills → instances → pages, inspect links and backlinks, switch workspaces, check health and sync conflicts, filter with `/`, press `?` for help, and quit with `q` or `Ctrl-C`.

## Next steps

- Sync across devices or a small team (2–15 people) with zero hidden clutter: [Workspaces & sync](/guides/workspaces-and-sync/)
- Enable Gemini, OpenAI, or OpenRouter hybrid vector search: [Embeddings & search](/guides/embeddings-and-search/)
- Set up canonical backups and recovery: [Backups & recovery](/guides/backups-and-recovery/)
