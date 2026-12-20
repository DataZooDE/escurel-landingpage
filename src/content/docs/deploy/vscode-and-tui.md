---
title: Escurel Desktop, VS Code Extension & TUI
description: "Compare Escurel's three interfaces: Escurel Desktop for menu-bar status, VS Code for editing and diff review, and escurel ui for terminal workflows."
---

Alongside AI clients (Claude Desktop, Claude Code, Codex, ChatGPT) and the CLI, Escurel ships three human interfaces tailored to different tasks.

## Choosing the Right Interface

| Interface | Primary Role | Best for |
|---|---|---|
| **Escurel Desktop** | Daily status & local setup | Checking daemon health, switching workspaces, opening `~/Escurel`, 1-click AI client wiring, conflict badges, backups, and login autostart |
| **VS Code Extension** *(embedded `.vsix`)* | Deep editing, diff review & governed runs | Authoring typed forms or raw Markdown, reviewing `Awaiting you` approval queues, tracing live run transcripts, and diff-merging sync conflicts |
| **Terminal UI (`escurel ui`)** *(k9s-style TUI)* | Keyboard-driven shell workflows | Browsing over SSH, inside `tmux`, or on headless Linux—searching, switching workspaces, reading `/readyz`, and triaging conflicts |

## Escurel Desktop

**Escurel Desktop** is a native menu-bar and system-tray interface installed via `brew install --cask datazoode/tap/escurel` (macOS), `winget install DataZoo.Escurel` (Windows), or `.AppImage`/`.deb` (Linux), and launched on first use by the Claude Code and Codex plugins.

What Escurel Desktop provides:

- **Guided setup:** Selects your `~/Escurel` workspace path (or an existing OneDrive, Google Drive, iCloud, or Obsidian folder), seeds `personal-kb`, and keeps runtime state in OS app data (see [Solo Local Mode](/deploy/local-mode/) for exact per-platform paths).
- **Daemon & index status:** Live indicator backed by `/readyz` showing running state and retrieval mode (`fts_only` vs `hybrid`).
- **Workspace switcher & folder shortcut:** Switch active workspaces on `/w/<name>/mcp` and open `~/Escurel/<workspace>/` directly in Finder, Explorer, or Files.
- **1-click AI client connectors:** Configure Claude Desktop, Claude Code, Codex, and VS Code without editing JSON files manually.
- **Operations & autostart:** Surface sync-conflict badges, run `escurel backup` or `escurel doctor`, and toggle login autostart.
- **Headless Linux fallback:** On Linux servers, WSL, or SSH sessions without a display server, Escurel skips the GUI layer and runs `escurel-server --local` in the background alongside the CLI and `escurel ui`.

## VS Code Extension (`editors/vscode`)

Release builds of `escurel` embed the matching `.vsix` package inside the binary (`ESCUREL_EMBED_VSIX`), so installation works offline via Escurel Desktop or the CLI:

```sh
# Install embedded .vsix and write user settings.json
escurel connect vscode

# Or target a compatible editor binary (e.g., Cursor)
escurel connect vscode --code-bin cursor

# Preview changes without modifying disk
escurel connect vscode --dry-run
```

See the compatibility table on [Install Escurel](/start/install/) for supported VS Code and OS versions (the secondary-sidebar Runs view requires a recent VS Code release).

### Security & Loopback `localTokenFile`

- Settings controlling gateway targets, credentials, or command execution (`escurel.gatewayUrl`, `escurel.auth.*`, `escurel.harness`, `escurel.shellHarness`) are **user-level only**. A repository's `.vscode/settings.json` cannot redirect your gateway or read a token, even in Restricted Mode.
- For loopback targets (`http://127.0.0.1:8080`), `escurel connect vscode` writes `escurel.auth.localTokenFile` pointing at your `0600` local token.
- `localTokenFile` is refused on non-loopback URLs—running `escurel connect vscode --server https://...` against [Hosted Escurel Cloud](/deploy/hosted-team/) or an [Organisation server](/deploy/server-mode/) removes `localTokenFile` so OIDC sign-in is used instead.
- Webviews never receive raw bearer tokens; the extension host validates every message before writing.

### Editing, Sync Conflicts, Review & Runs Views

- **Workspace switcher & Sync Conflicts tree:** Switch between `/w/<name>/mcp` workspaces and inspect, diff, merge, and delete OS sync copies or `PeerMirror` conflicts reported by `/w/<name>/readyz`.
- **Knowledge browser:** Traverse skills and instances, run hybrid search, follow `[[wikilinks]]`, and edit pages as a typed form or raw Markdown.
- **Review queue (`Awaiting you`):** Inspect Inbox items, review diffs with comments, and promote or discard individual drafts or changesets.
- **Live threads & Runs control center:** Trace `event → run → changeset → follow-on events`, inspect step-by-step transcripts and token cost, approve or cancel active runs, steer compatible live runs, and start governed runs (background, plan-first, or terminal with a single-run minted token).
- **Usage, Agents & Runtimes views:** Admins inspect token/cost rollups (24 h / 7 d / 30 d), agent profiles and scopes, and registered `escurel-runner` status (`online`, `stale`, `stopped`).

### Companion Extension API

Third-party extensions (`extensionDependencies: ["escurel.escurel"]`) can consume `EscurelExtensionApi` (`apiVersion: 1`) to register Overview tiles, skill page renderers, focus profiles, `registerPageAugment`, `registerReviewHook`, and `registerInboxDecorator` without modifying Escurel.

## Terminal UI (`escurel ui`)

For keyboard-driven workflows over SSH, inside `tmux`, or on headless Linux hosts, launch the terminal UI (`crates/escurel-tui`):

```sh
escurel ui

# Target a specific local workspace or remote server
escurel ui --workspace work
escurel ui --server https://escurel.example.com --token "$ESCUREL_TOKEN"
```

Capabilities in `escurel ui`:

- Navigate **skills → instances → pages** and run hybrid search across the active workspace.
- Switch active local workspaces (`/w/<name>/mcp`).
- Check daemon health, `retrieval_mode` (`hybrid` vs `fts_only`), and `/readyz` notices.
- Inspect and triage sync conflicts directly in the shell.

| Key | Action |
|---|---|
| `/` | Filter current list / search |
| `?` | Show keybinding help |
| `q` or `Ctrl-C` | Quit `escurel ui` |

Because `escurel ui` takes over the terminal in raw mode with an alternate screen, it never emits JSON output.

## Browser-Based Web Workbench

For Organisation users who need VS Code in the browser without local installation, see the **Browser Web Workbench** section in [SQL, SAP (ERPL), Runner & Teams Bridge](/deploy/integrations/).

## Next Steps

- Install Escurel Desktop, AI client plugins, or CLI: [Install Escurel](/start/install/)
- Review local guardrails and OS paths: [Solo Local Mode (`ESCUREL_MODE=local`)](/deploy/local-mode/)
- Learn how review queues work: [Draft Reviews, ACLs & Learning Loops](/model/review-and-loops/)
- Check all `escurel connect` flags: [CLI Command Reference](/reference/cli/)
