---
title: VS Code Extension & Terminal UI (TUI)
description: "Browse skills, edit typed Markdown, review held drafts, and resolve sync conflicts with Escurel's embedded VS Code extension or k9s-style escurel ui."
---

In addition to CLI and MCP clients, Escurel ships two first-class interactive interfaces: a **VS Code extension** (embedded right inside release binaries for offline install) and a **k9s-style Terminal UI** (`escurel ui`).

## VS Code Extension (`editors/vscode`)

Release builds of the `escurel` CLI embed the matching `.vsix` extension archive directly inside the binary (`ESCUREL_EMBED_VSIX`). One command installs it offline and configures your user settings:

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
- For safety, `localTokenFile` is **strictly refused on non-loopback URLs** — running `escurel connect vscode --server https://...` omits or removes `localTokenFile` so OIDC sign-in is used instead.
- Webviews never hold raw bearer tokens; every message is validated in the extension host before writing.

### Local Mode & Multi-Workspace Features

- **Workspace switcher:** Switch seamlessly between `/w/<name>/mcp` workspaces (`personal`, `work`, `team`) on your local daemon.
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

For fast keyboard-driven browsing over SSH or inside tmux, launch the built-in k9s-style terminal UI (`crates/escurel-tui`):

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

Need VS Code in the browser with zero local install for business users? See the **Web Workbench** section in [SQL, SAP (ERPL), Runner & Teams Bridge](/deploy/integrations/) for the hardened `code-server` deployment behind a login page with terminals, uploads, and extensions stripped out.

## Next Steps

- Configure `local` workspaces in [Local Mode (`ESCUREL_MODE=local`)](/deploy/local-mode/).
- Review draft promotion workflows in [Draft Reviews, ACLs & Learning Loops](/model/review-and-loops/).
- Check every `escurel connect` flag in the [CLI Command Reference](/reference/cli/).
