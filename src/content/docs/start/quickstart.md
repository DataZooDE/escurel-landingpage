---
title: Solo Quickstart — First Workspace & Recall
description: "Initialize a Solo Escurel workspace, verify the local daemon, write a typed decision page, and run search, resolve, and expand over plain Markdown."
---

This walkthrough initializes a local Solo workspace (`~/Escurel/personal/`) seeded with the 5-skill `personal-kb` pack and offline BM25 full-text search (`--provider zero`, requiring no Docker and no API key).

## Step 1 — Install and initialize

### Option A — Inside your AI client (no separate install)

- **Claude Desktop:** Download `escurel.mcpb` from [GitHub Releases](https://github.com/DataZooDE/escurel/releases), double-click it (or drag into **Settings → Extensions**), and confirm `~/Escurel` in the native folder picker.
- **Claude Code:**
  ```text
  /plugin marketplace add DataZooDE/escurel
  /plugin install escurel@escurel
  ```
- **Codex (CLI & Desktop):**
  ```sh
  codex plugin marketplace add DataZooDE/escurel
  codex plugin add escurel
  ```

On first use, both plugins fetch the checksum-verified release binary (`SHA256SUMS`), initialize `~/Escurel/personal/`, and start the local daemon (opening Escurel Desktop too if it is already installed). Ask your AI client to set up Escurel or run `/escurel:setup` (`escurel-setup` plugin skill) to detect sync folders and wire other clients — see [Claude Code & Codex plugins](/guides/claude-code-plugin/).

### Option B — Escurel Desktop & CLI

```sh
# macOS (Apple Silicon)
brew install --cask datazoode/tap/escurel

# Windows (amd64)
winget install DataZoo.Escurel

# Linux (amd64)
brew install datazoode/tap/escurel

# Ephemeral CLI (no permanent install)
uvx escurel init --pack personal-kb
```

If you installed via Path B (CLI) rather than finishing inside Escurel Desktop, initialize the default workspace and start the local daemon:

```sh
escurel init --pack personal-kb
escurel up
```

Pass `--workspace`, `--pack project-memory`, `--provider`, or `--sync-dir` to customize initialization; see [CLI reference](/reference/cli/) for all flags. For `.dmg`/`.msi`/Scoop/`.AppImage`/`.deb` packages, pinned runtime versions, or building from source, see [Packages & source](/start/install/).

## Step 2 — Verify the daemon and workspace layout

Check daemon readiness, token permissions, and the generated workspace directory:

```sh
escurel status --format table
escurel doctor --format table
ls ~/Escurel/personal/
```

Expected result:

- `escurel status` reports the loopback daemon (`127.0.0.1:8080`, or automatic fallback in `127.0.0.1:18420..=18499` if `8080` is busy) and the `personal` workspace as ready.
- `escurel doctor` verifies the `0600` bearer token, lock file, and zero sync conflicts.
- `~/Escurel/personal/` contains only `markdown/` (`skills/` and `instances/`) and `blobs/`. The `personal-kb` starter pack is embedded in the binary and materializes automatically, so `skills/` already holds the five starter skills with Title Case titles (`Note`, `Project`, `Decision`, `Person`, `Document`).

`config.toml` lives in the OS config directory (`~/.config/escurel/`, or `%APPDATA%\escurel\` on Windows); the bearer token, `server.lock`, and `escurel.duckdb` stay in OS app data — see [Solo Local Mode](/deploy/local-mode/) for per-OS paths and [Connect AI clients & MCP](/guides/mcp-and-clients/) for `escurel connect`.

## Step 3 — Write a decision page and run `search → resolve → expand`

Create a `decision` instance through the CLI (reads Markdown from stdin and validates YAML frontmatter against the `decision` Escurel skill):

```sh
escurel page update markdown/instances/decision/use-offline-bm25.md <<'EOF'
---
kind: instance
skill: decision
id: use-offline-bm25
at: 2026-10-14T09:30:00Z
title: Start with offline BM25 search
status: active
tags: "retrieval, local"
---

Use --provider zero for Solo laptops so full-text search runs offline with no API key.
EOF
```

Writing the same `.md` file directly under `~/Escurel/personal/markdown/instances/decision/` also triggers indexing via the folder watcher. Once you add `project` or `document` pages, link them in frontmatter with quoted wikilinks such as `project: "[[project::atlas-kb]]"`.

Run the three recall commands (JSON by default for scripts; `--format table` formats terminal output):

```sh
escurel search "offline BM25" --k 5 --format table
escurel resolve '[[decision::use-offline-bm25]]'
escurel page expand markdown/instances/decision/use-offline-bm25.md
```

What each call verifies:

- `search` returns ranked block snippets with `page_id` and block `anchor` (`blk-0`).
- `resolve` maps `[[decision::use-offline-bm25]]` to `markdown/instances/decision/use-offline-bm25.md` with `"exists": true`.
- `page expand` returns parsed frontmatter, body text, outbound wikilinks, and `content_sha256` (passed as `base_sha256` on subsequent compare-and-swap updates).

Stop the local daemon cleanly anytime from Escurel Desktop or with `escurel down`.

## Step 4 — See the same workspace in Escurel Desktop

<figure class="doc-shot">
  <img src="/images/ui/desktop-overview.png" width="1220" height="780" loading="lazy" decoding="async" alt="Escurel Desktop Overview for the personal workspace: 9 skills, 28 pages, offline keyword search, zero sync conflicts, Quick Actions, and copyable Try Asking Claude prompts." />
  <figcaption>Overview: workspace path, daemon address, page counts, retrieval mode, and prompts to paste into your AI client.</figcaption>
</figure>

Open **Explore** to browse skills, instances, Page-as-UI, Raw Markdown, backlinks, search, and held-for-review drafts natively — or click **Running** to open **Runtime Details** (live processes, DuckDB sizes, MCP tools/apps, and redacted logs). To enable opt-in local agent automation later, run `escurel runner detect` (finds `claude`, `codex`, `gemini`, and `agy`, plus `pi` as detect-only and the built-in `echo` test harness) and `escurel runner up`.

<figure class="doc-shot">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="/images/ui/desktop-explore.png" />
    <source type="image/webp" srcset="/images/ui/walkthrough-explore-review.webp" />
    <img src="/images/ui/walkthrough-explore-review.gif" width="1040" height="664" loading="lazy" decoding="async" alt="Animated walkthrough of Escurel Desktop: Overview, Knowledge Explorer, the compact Backlinks and Context drawer, and a structured draft diff." />
  </picture>
  <figcaption>Overview → Explore → <code>Backlinks &amp; Context</code> drawer → draft diff review.</figcaption>
</figure>

For every view, see [Escurel Desktop UI & Visual Tour](/guides/desktop-ui/).

## Next steps

- Ingest PDF, DOCX, PPTX, XLSX, and Markdown trees: [Document ingestion](/guides/document-ingestion/)
- Sync across laptops with OneDrive, Google Drive, Dropbox, Obsidian, or `PeerMirror`: [Workspaces & Solo multi-device sync](/guides/workspaces-and-sync/)
- Enable hosted or local semantic embeddings alongside BM25: [Embeddings & search](/guides/embeddings-and-search/)
- Compare Escurel Desktop, the VS Code extension, and `escurel ui`: [Escurel Desktop, VS Code & TUI](/deploy/vscode-and-tui/)
