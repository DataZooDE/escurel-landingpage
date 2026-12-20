---
title: 3-Minute Solo Quickstart
description: "Start Solo in 3 minutes: install inside Claude Desktop, Claude Code, or Codex, or launch the Desktop Tray app with clean ~/Escurel plain Markdown."
---

Get a persistent, searchable plain-Markdown memory running for **Solo (1 person)** in under three minutes — with **zero Docker**, **zero server boilerplate**, and **zero API key required** (free offline BM25 full-text search works immediately).

## Step 1 — Pick your fastest entry point

### Option A: Start inside your AI app (zero separate install)

- **Claude Desktop:** Download **`escurel.mcpb`** from [GitHub Releases](https://github.com/DataZooDE/escurel/releases), double-click it (or drag into **Settings → Extensions**), and pick `~/Escurel` in the native Folder Picker. Zero terminal required.
- **Claude Code:** Run inside Claude Code:
  ```text
  /plugin marketplace add DataZooDE/escurel
  /plugin install escurel@escurel
  ```
- **Codex (CLI & Desktop app):** Run:
  ```sh
  codex plugin marketplace add DataZooDE/escurel
  codex plugin add escurel
  ```

Both Claude Code and Codex self-bootstrap the signed GitHub Release binary with `SHA256SUMS` verification on first use, auto-initialize `~/Escurel/personal` with the 5-skill `personal-kb` pack, and start the Tauri tray icon automatically.

#### Let the agent finish setup for you (`escurel-setup`)

Tell your AI assistant:

> **"Set up Escurel for me"** *(or invoke `/escurel:setup`)*

The agent-native setup skill asks **3 quick questions**, detects existing cloud sync folders (**OneDrive, Google Drive, iCloud, Obsidian**) and installed AI clients (**Claude Desktop, Claude Code, Codex, VS Code**), wires them up, runs `escurel doctor`, and ingests your first folder.

### Option B: Start from Escurel Desktop (Tray App) & CLI

Install the Tauri v2 Desktop Tray app and CLI (or run zero-install via `uvx escurel`):

```sh
# macOS (Apple Silicon) — or download the signed .dmg
brew install --cask datazoode/tap/escurel

# Windows (amd64) — or download the signed .msi (Scoop also supported)
winget install DataZoo.Escurel

# Linux (amd64) — or download .AppImage / .deb (headless daemon fallback included)
brew install datazoode/tap/escurel
```

Launch **Escurel** from your Applications / Start menu to walk through the slim tray setup wizard — or initialize straight from the terminal:

```sh
escurel init --pack personal-kb
escurel up
```

Useful optional flags on `escurel init`:

| Flag | Purpose |
|---|---|
| `--workspace <name>` | Choose a custom workspace name (default: `personal`, stored at `~/Escurel/<name>/`). |
| `--pack project-memory` | Seed the 15-skill data-science provenance pack instead of `personal-kb`. |
| `--provider gemini\|openai\|openrouter` | Enable hosted semantic embeddings right away (default: `zero` = `$0` offline BM25). |
| `--sync-dir <path>` | Point canonical `markdown/` and `blobs/` at OneDrive, Google Drive, Dropbox, iCloud, or an Obsidian vault. |
| `--listen <host:port>` | Override the default loopback bind (`127.0.0.1:8080`). |

## Step 2 — Check your clean folder split

Open `~/Escurel/personal/` — you will see **only** plain `.md` files (`markdown/skills/`, `markdown/instances/`) and `blobs/`, with zero hidden clutter.

All machine-local runtime files stay strictly inside your OS app data directory:

- **macOS:** `~/Library/Application Support/escurel/`
- **Linux:** `~/.config/escurel/config.toml` and `~/.local/share/escurel/`
- **Windows:** `%APPDATA%\escurel\config.toml` and `%LOCALAPPDATA%\escurel\`

That keeps `config.toml`, your `0600` bearer token, `server.lock`, `escurel.duckdb`, and cached binaries safely out of any cloud-synced folder.

## Step 3 — Verify health & connect more AI apps

Check status directly from the **Escurel Tray popover** (green status dot + 1-click AI app connectors) or via CLI:

```sh
escurel status --format table
escurel doctor --format table
```

Wire additional clients anytime with 1 click in the Tray app or via `escurel connect`:

```sh
escurel connect claude-code        # ~/.claude.json (or ./.mcp.json with --scope project)
escurel connect claude-desktop     # merges into claude_desktop_config.json (or use escurel.mcpb)
escurel connect vscode             # installs the embedded .vsix offline & writes settings.json
```

All `connect` commands default to the compact **10-tool (`< 8 KB`) `personal` MCP profile** and accept `--dry-run` to preview edits first. See [Connect Claude Desktop, Codex, VS Code & MCP](/guides/mcp-and-clients/).

## Step 4 — Ingest documents and folders

Drop plain `.md` files directly into `~/Escurel/personal/markdown/` (or your `--sync-dir`) and the native folder watcher indexes them automatically. For PDF, DOCX, PPTX, XLSX, Markdown, and text trees, run `escurel ingest`:

```sh
# Single file (MIME type inferred automatically from extension)
escurel ingest ./reports/q4-review.pdf

# Whole folders recursively
escurel ingest ./notes/ ./specs/ --recursive

# Script / CI mode: exit non-zero if any file fails
escurel ingest ./docs/ --recursive --fail-on-error
```

Originals remain untouched under `blobs/`, while extracted chunks are indexed as searchable `document` instances.

## Step 5 — Search, resolve, and expand

The `escurel` CLI emits stable JSON by default for scripts and agents; pass `--format table` for human output.

```sh
escurel search "renewal pricing" --k 5 --format table
escurel resolve '[[project::atlas-kb]]'
escurel page expand markdown/instances/project/atlas-kb.md
```

## Step 6 — Pick your daily interface

- **Menu Bar / System Tray:** Quiet daily status dot, workspace switch, open `~/Escurel`, 1-click AI app connectors, sync conflicts, backup/doctor, and login autostart.
- **VS Code (`escurel connect vscode`):** Deep Markdown and typed-form editing, visual diff review, and sync conflict merging.
- **Terminal UI (`escurel ui`):** Keyboard-driven k9s-style terminal browser (`/` to filter, `?` for help, `q` to quit).

Stop the local daemon cleanly anytime from the Tray popover or with `escurel down`.

## Next steps

- Sync your laptops cleanly with OneDrive, Google Drive, Dropbox, Obsidian, or `PeerMirror`: [Workspaces & Solo multi-device sync](/guides/workspaces-and-sync/)
- Upgrade your workspace for a 2–25 person team with zero sync-conflict ops: [Hosted Escurel Cloud (Team & Department)](/deploy/hosted-team/)
- Turn on Gemini, OpenAI, or OpenRouter hybrid vector search: [Embeddings & search](/guides/embeddings-and-search/)
- Set up canonical snapshots: [Backups & recovery](/guides/backups-and-recovery/)
