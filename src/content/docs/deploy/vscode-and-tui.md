---
title: Desktop Tray, VS Code Extension & TUI
description: "Choose the right Escurel interface: the Tauri Desktop Tray for daily status, VS Code for deep editing and diff review, or escurel ui for terminal speed."
---

Alongside AI harnesses (Claude Desktop, Claude Code, Codex, ChatGPT) and the CLI, Escurel ships three complementary human interfaces — each built for a distinct job so you never fight the wrong tool.

## Choosing the Right Interface

| Interface | Role | Best for |
|---|---|---|
| **Escurel Desktop Tray** *(Tauri v2 Menu Bar / System Tray)* | **Quiet daily status & configuration** | Seeing daemon health at a glance, switching workspaces, opening `~/Escurel`, 1-click AI app connectors, sync conflict alerts, backup/doctor, and login autostart. |
| **VS Code Extension** *(embedded `.vsix`)* | **Deep editing, diff review & governed runs** | Authoring typed Markdown or forms, reviewing `Awaiting you` owner-approval diffs, tracing live run transcripts, and visually merging sync conflicts. |
| **Terminal UI (`escurel ui`)** *(k9s-style TUI)* | **Keyboard-driven terminal power use** | Fast browsing over SSH, inside `tmux`, or on headless Linux workstations — searching, switching workspaces, checking `/readyz`, and triaging conflicts without leaving the shell. |

## Escurel Desktop Tray (Tauri v2 Companion)

Installed automatically with **Escurel Desktop** (`brew install --cask datazoode/tap/escurel` on macOS, `winget install DataZoo.Escurel` on Windows, or `.AppImage`/`.deb` on Linux) — and launched on first use by the Claude Code and Codex plugins — the Tauri v2 companion sits quietly in your Menu Bar or System Tray like 1Password or Dropbox:

- **Slim setup wizard:** Picks your clean `~/Escurel` workspace folder (or existing OneDrive / Google Drive / iCloud / Obsidian sync folder), initializes `personal-kb`, and keeps `config.toml`, your `0600` bearer token, `server.lock`, and `escurel.duckdb` safely in OS app data.
- **Live status popover wrapping the CLI:**
  - Status dot showing daemon and index health (`/readyz`)
  - One-click workspace switcher across `/w/<name>/mcp`
  - Instant shortcut to open `~/Escurel/<workspace>/` in Finder, Explorer, or Files
  - **1-click AI app connectors** for Claude Desktop, Claude Code, Codex, and VS Code
  - Sync conflict badge, manual backup trigger, `escurel doctor` check, and login autostart toggle
- **Graceful headless fallback on Linux:** On Linux servers, WSL, or SSH sessions without a display server, Escurel skips the tray UI and runs `escurel-server --local` cleanly as a background daemon paired with the CLI and `escurel ui`.

## VS Code Extension (`editors/vscode`)

When you want deep editing, visual diff review, or full control over governed agent runs, use the VS Code extension. Release builds of `escurel` embed the matching `.vsix` directly inside the binary (`ESCUREL_EMBED_VSIX`), so installation works offline — via 1 click in the Tray popover or from the CLI:

```sh
# Install embedded .vsix and write user settings.json
escurel connect vscode

# Or target a compatible editor binary (e.g., Cursor)
escurel connect vscode --code-bin cursor

# Preview changes without modifying disk
escurel connect vscode --dry-run
```

Minimum supported VS Code version is **1.104** (required for the secondary-sidebar Runs view).

### Security & Loopback `localTokenFile`

- Settings that control where credentials go or what commands execute (`escurel.gatewayUrl`, `escurel.auth.*`, `escurel.harness`, `escurel.shellHarness`) are **user-level only**. A repository's `.vscode/settings.json` cannot redirect your gateway or steal a token, even in Restricted Mode.
- When connecting to a local daemon (`http://127.0.0.1:8080`), `escurel connect vscode` writes `escurel.auth.localTokenFile` pointing at your `0600` token file.
- For safety, `localTokenFile` is **strictly refused on non-loopback URLs** — running `escurel connect vscode --server https://...` (against [Hosted Escurel Cloud](/deploy/hosted-team/) or an [Organisation server](/deploy/server-mode/)) omits or removes `localTokenFile` so OIDC sign-in is used instead.
- Webviews never hold raw bearer tokens; every message is validated in the extension host before writing.

### Local Mode & Multi-Workspace Features

- **Workspace switcher:** Switch seamlessly between `/w/<name>/mcp` workspaces (`personal`, `work`, `research`) on your local daemon.
- **Sync Conflicts tree:** Displays OS cloud-sync conflict copies and `PeerMirror` conflict files reported by `/w/<name>/readyz` so you can inspect, diff, merge, and remove them safely without silent data loss.

### Knowledge, Review & Runs Views

- **Browse & edit Knowledge:** Traverse skills and instances, run hybrid search, follow `[[wikilinks]]`, and open any instance either as a **typed form** or as raw **Markdown**.
- **Review queue (`Awaiting you`):** Inspect Inbox items, view diffs with comments, and promote or discard individual drafts or entire changesets.
- **Follow live threads:** Trace `event → run → changeset → follow-on events` in real time, and view each run's plan, attempts, cost, and step-by-step **Transcript**.
- **Runs control center (secondary sidebar):** See what is running now (cancel it), what waits for plan approval, what needs attention (retry with reason), and filterable history with daily summaries. Live runs supporting steering accept messages as their next turn.
- **Start governed runs:** Trigger a skill from an instance or thread — in the background, *first make a plan* and approve it, or in a terminal with a single-run minted token.
- **Usage, Agents & Runtimes views:** Admins roll up tokens and cost (24 h / 7 d / 30 d), inspect agent profiles and scopes, and monitor registered `escurel-runner` instances (online, stale, or stopped) with their labels and harnesses.

### Companion Extension API

Companion extensions (`extensionDependencies: ["escurel.escurel"]`) receive `EscurelExtensionApi` (`apiVersion: 1`) without patching Escurel itself — supporting custom Overview tiles, skill page renderers, focus profiles, `registerPageAugment`, `registerReviewHook`, and `registerInboxDecorator`.

## Terminal UI (`escurel ui`)

For fast keyboard-driven power use over SSH, inside `tmux`, or on headless Linux machines, launch the built-in k9s-style terminal UI (`crates/escurel-tui`):

```sh
escurel ui

# Target a specific local workspace or remote server
escurel ui --workspace work
escurel ui --server https://escurel.example.com --token "$ESCUREL_TOKEN"
```

### What You Can Do in `escurel ui`

- Drill down smoothly through **skills → instances → pages**.
- Run hybrid search across the active workspace.
- Switch active local workspaces (`/w/<name>/mcp`).
- Inspect daemon health, `retrieval_mode` (`hybrid` vs FTS-only `zero`), and `/readyz` notices.
- View and triage **sync conflicts** directly in the terminal.

### Core Keybindings

| Key | Action |
|---|---|
| `/` | Filter current list / search |
| `?` | Show keybinding help |
| `q` or `Ctrl-C` | Quit `escurel ui` |

Because `escurel ui` owns the terminal in raw mode with an alternate screen, it never emits JSON output.

## Browser-Based Web Workbench

Need VS Code in the browser with zero local install for business users in an Organisation deployment? See the **Web Workbench** section in [SQL, SAP (ERPL), Runner & Teams Bridge](/deploy/integrations/) for the hardened `code-server` deployment behind a login page with terminals, uploads, and extensions stripped out.

## Next Steps

- Install Escurel Desktop Tray, AI app plugins, or CLI: [Install Escurel](/start/install/)
- Configure Solo workspaces and guardrails: [Solo Local Mode (`ESCUREL_MODE=local`)](/deploy/local-mode/)
- Review owner-approval workflows: [Draft Reviews, ACLs & Learning Loops](/model/review-and-loops/)
- Check every `escurel connect` flag in the [CLI Command Reference](/reference/cli/)
