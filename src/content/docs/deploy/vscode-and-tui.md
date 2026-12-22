---
title: Escurel Desktop, VS Code Extension & TUI
description: "Compare Escurel's three interfaces: Escurel Desktop for menu-bar status, VS Code for editing and diff review, and escurel ui for terminal workflows."
---

Alongside AI clients (Claude Desktop, Claude Code, Codex, ChatGPT) and the CLI, Escurel ships three human interfaces tailored to different tasks.

## Choosing the Right Interface

| Interface | Primary Role | Best for |
|---|---|---|
| **Escurel Desktop** | Daily status, browsing & local setup | Checking daemon health, inspecting Runtime Details/logs, browsing pages/skills (Knowledge Explorer), switching workspaces, opening `~/Escurel`, 1-click AI client wiring, conflict badges, backups, login autostart, and optional local runner control |
| **VS Code Extension** *(embedded `.vsix`)* | Deep editing, diff review & governed runs | Authoring typed forms or raw Markdown, reviewing `Awaiting you` approval queues, tracing live run transcripts, and diff-merging sync conflicts |
| **Terminal UI (`escurel ui`)** *(k9s-style TUI)* | Keyboard-driven shell workflows | Browsing over SSH, inside `tmux`, or on headless Linux—searching, switching workspaces, reading `/readyz`, and triaging conflicts |

## Escurel Desktop

**Escurel Desktop** is a native menu-bar and system-tray interface installed via `brew install --cask datazoode/tap/escurel` (macOS), `winget install DataZoo.Escurel` (Windows), or `.AppImage`/`.deb` (Linux), and opened automatically by the Claude Code and Codex plugins when installed.

<figure class="doc-shot">
  <img src="/images/ui/desktop-overview.png" width="1220" height="780" loading="lazy" decoding="async" alt="Escurel Desktop Overview showing the personal workspace, daemon status, page counts, Quick Actions, and prompts for Claude." />
  <figcaption>Escurel Desktop Overview at the default 1220×780 window size.</figcaption>
</figure>

For a screen-by-screen walkthrough, see [Escurel Desktop UI & Visual Tour](/guides/desktop-ui/).

What Escurel Desktop provides:

- **Guided setup:** Selects your `~/Escurel` workspace path (or an existing OneDrive, Google Drive, iCloud, or Obsidian folder), seeds `personal-kb`, and keeps runtime state in OS app data (see [Solo Local Mode](/deploy/local-mode/) for exact per-platform paths).
- **Built-in Knowledge Explorer (`Explore`):** Browse skills and instances, inspect **Page-as-UI** forms or toggle **Raw Markdown** (with `base_sha256` compare-and-swap save), follow inbound **backlinks** and outbound wikilinks, run hybrid search, and review **held-for-review drafts** directly inside the native app. Powered by the shared Lit UI kit (`packages/escurel-ui`) reused across the VS Code `.vsix` extension and the 7 embedded `ui://` MCP Apps.
- **Clickable `Running` → Runtime Details inspector:** Clicking either the top-right `Running` pill or the bottom-left status footer opens **Runtime Details** with four tabs: **Processes & Databases** (live `escurel-server` / `escurel-runner` PIDs, workspace DuckDB paths, and on-disk sizes), **MCP Tools & Apps** (active MCP endpoints, all `7` embedded `ui://` MCP Apps, and a searchable tool catalogue with **`Personal (10)` | `Knowledge (21)` | `All (76)`** profile filter pills defaulting to `Personal (10)` in Solo mode), **Server Log**, and **Runner Log** (ANSI-stripped plain output with bearer tokens and API keys redacted). The same profile filter pills appear in **Inspector → Tools**.
- **Layout that fits small windows:** Desktop opens at `1220×780` (minimum `900×640`). When the Explorer is `860px` wide or narrower, the right pane folds into a `Context` button that opens the **Backlinks & Context** drawer. Built-in **System skills** stay collapsed so your own skills come first.
- **Structured Draft Diff:** Held drafts show frontmatter field changes, body block changes, and the raw proposed Markdown before you **Approve** or **Discard**.
- **Daemon & index status:** Live indicator backed by `/readyz` showing running state, bound loopback port (`127.0.0.1:8080`, or automatic fallback in `18420..=18499`), and retrieval mode (`fts_only` vs `hybrid`).
- **Workspace switcher & folder shortcut:** Switch active workspaces on `/w/<name>/mcp` and open `~/Escurel/<workspace>/` directly in Finder, Explorer, or Files.
- **1-click AI client connectors:** Configure Claude Desktop, Claude Code, Codex, and VS Code without editing JSON files manually.
- **Safe API-key detection & `0600` override:** Detects provider keys already present in your environment (`GEMINI_API_KEY`, `OPENAI_API_KEY`, `OPENROUTER_API_KEY`) and lets you accept or override them into `<data_dir>/secrets/<provider>.key` (mode `0600` on Unix) without ever placing keys inside `~/Escurel/`.
- **Opt-in Workbench unlock (`escurel-runner`):** Off by default so Solo stays lightweight. Starting the bundled local runner (`escurel runner up`) unlocks **Inbox & Events** and **Runs & Harnesses**, **Run with Harness…**, and live run controls (**Pause Runner**, **Resume Runner**, **Cancel run**, **Retry**, and **Steer**). **Inspector** is toggled separately via **Settings → Developer Inspector** in Solo mode, while **Chat** (and capability-gated **Inbox**, **Runs**, and **Inspector**) unlocks only when connected to a remote Team/Organisation gateway.
- **Operations & autostart:** Surface sync-conflict badges, run `escurel backup` or `escurel doctor`, and toggle login autostart.
- **Headless Linux fallback:** On Linux servers, WSL, or SSH sessions without a display server, Escurel skips the GUI layer and runs `escurel-server --local` in the background alongside the CLI and `escurel ui`.

<figure class="doc-shot">
  <img src="/images/ui/desktop-explore.png" width="1220" height="780" loading="lazy" decoding="async" alt="Knowledge Explorer with the skills tree on the left, the SUP-05 Motors supplier page in the center, and provenance, backlinks, and outbound links on the right." />
  <figcaption>Explore: skills tree and pending drafts, Page-as-UI, and provenance with 8 backlinks.</figcaption>
</figure>

<figure class="doc-shot">
  <img src="/images/ui/desktop-draft-diff.png" width="1220" height="780" loading="lazy" decoding="async" alt="Draft diff for SUP-05 Lead-Time Mean Review with Approve and Discard buttons, a review summary, four frontmatter changes, and one replaced body block." />
  <figcaption>Structured Draft Diff: four changed fields and one replaced block, held until you approve.</figcaption>
</figure>

<figure class="doc-shot">
  <img src="/images/ui/desktop-runtime-tools.png" width="1220" height="780" loading="lazy" decoding="async" alt="Runtime Details MCP Tools and Apps tab with two endpoints, seven MCP Apps, and Personal, Knowledge, and All tool filters." />
  <figcaption>Runtime Details → MCP Tools &amp; Apps: endpoints, 7 <code>ui://</code> apps, and the 76-tool Solo catalogue.</figcaption>
</figure>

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
