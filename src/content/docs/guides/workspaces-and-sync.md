---
title: Workspaces & Solo Multi-Device Sync
description: "Run multiple workspaces in ~/Escurel and sync devices via OneDrive, Google Drive, Dropbox, Obsidian, or PeerMirror with explicit conflict triage."
---

Solo local mode lets one user run multiple isolated workspaces on a single daemon and synchronize canonical plain-Markdown files across personal machines (macOS, Windows, and Linux) via a synced cloud folder (`--sync-dir`) or direct Cloud API (`PeerMirror`), with no central server.

> **Working with multiple people?** Once two or more teammates edit shared files concurrently, file-level sync generates conflict copies and lacks owner-approval queues. For 2–25 people, move to [Hosted Escurel Cloud (Early Access)](/deploy/hosted-team/) or [Organisation — Self-Hosted Server Mode](/deploy/server-mode/).

## Named Workspaces on One Daemon

A single local daemon (`escurel-server --local`) serves every configured workspace under `/w/<name>/mcp` and `/w/<name>/readyz`. Each visible folder under `~/Escurel/<workspace>/` contains only canonical `markdown/` and `blobs/`; `config.toml` lives in the OS config directory, while derived DuckDB indexes, `server.lock`, and tokens remain in OS app data (see [Solo Local Mode](/deploy/local-mode/) for exact per-platform paths and overlap guards).

```sh
# List configured workspaces
escurel workspace list --format table

# Add a second workspace synced across your own machines via OneDrive
escurel workspace add work --pack personal-kb --sync-dir ~/OneDrive/Escurel/work

# Switch the default active workspace
escurel workspace use work

# Remove a workspace from config.toml (add --purge to also delete local files)
escurel workspace remove scratch
```

Target a specific workspace on any CLI invocation without changing the default:

```sh
escurel --workspace personal search "tax receipts"
ESCUREL_WORKSPACE=work escurel search "Q4 roadmap"
```

You can also switch active workspaces in **Escurel Desktop**, `escurel ui`, or the VS Code extension's Workspace Switcher.

## Choosing a Solo Multi-Device Sync Strategy

| Strategy | How It Syncs | Best for |
|---|---|---|
| **Synced folder (`--sync-dir`)** | Delegates file transport to OneDrive, Google Drive, Dropbox, iCloud, or Obsidian Sync | Laptops and desktops already running a native cloud-drive client |
| **Direct Cloud API (`PeerMirror`)** | Talks directly to personal OneDrive (Microsoft Graph) or Google Drive My Drive via RFC 8628 OAuth | Linux or headless workstations without a desktop cloud-drive client |

## Strategy A — Synced Cloud Folder (`--sync-dir`)

Point a workspace at any folder managed by your desktop sync client (or run `/escurel:setup` to detect existing OneDrive, Google Drive, iCloud, or Obsidian folders):

```sh
escurel init --workspace personal --pack personal-kb --sync-dir ~/OneDrive/Escurel/personal

# Add a second synced workspace later
escurel workspace add research --pack project-memory --sync-dir ~/Google\ Drive/My\ Drive/Escurel/research
```

Operational mechanics:

- **No DuckDB corruption:** Because `escurel.duckdb` and its WAL stay inside OS app data (never inside `--sync-dir`), two devices never write to the same DuckDB file over cloud storage.
- **Native file watching:** Local mode watches `--sync-dir` via OS file events (`notify`), debounces burst writes from sync clients, and re-indexes incoming edits automatically.

## Strategy B — Ownerless `PeerMirror` Cloud API (RFC 8628)

On Linux or headless hosts without a desktop sync client, configure `PeerMirror` directly against personal OneDrive or Google Drive My Drive:

```sh
# Personal OneDrive
escurel mirror login onedrive \
  --folder "Escurel/personal" \
  --client-id "<azure-public-client-id>" \
  --device-name "macbook-pro" \
  --sync-secs 30

# Google Drive (My Drive)
escurel mirror login gdrive \
  --folder "Escurel/work" \
  --client-id "<google-oauth-client-id>" \
  --device-name "linux-desktop" \
  --sync-secs 30
```

Run `escurel mirror login` on each personal device pointing at the same cloud folder with a distinct `--device-name`. Pass `--dry-run` to inspect planned configuration changes without running OAuth or editing `config.toml`.

Operational properties:

- **Local-only OAuth tokens:** Credentials remain inside OS-local `0700` / `0600` storage—never inside the synced folder or `escurel backup` archives.
- **Content-hashed sync:** Local writes push their SHA-256 content hash to the remote folder; deletions propagate explicitly; background pulls poll every `--sync-secs` seconds (default `30`).
- **Endpoint overrides:** Optional `--device-code-url`, `--token-url`, and `--api-base` flags support sovereign clouds and local test fixtures.

:::caution[Local mode only]
`ESCUREL_MIRROR_MODE=peer` is allowed only in `ESCUREL_MODE=local`. Self-hosted `ESCUREL_MODE=server` rejects `peer` at boot and enforces single-owner `four-eyes` store proposals instead.
:::

## Conflict Detection & Step-by-Step Resolution

Neither sync strategy overwrites concurrent offline edits silently:

- **Desktop sync clients** create provider-specific conflict copies (for example `note-LAPTOP-A.md` or `note (conflicted copy ...).md`).
- **`PeerMirror`** writes the diverging remote revision alongside the canonical page as `<name>.conflict-<device>-<timestamp>.md`.

Escurel surfaces detected conflicts in five places:

1. **Escurel Desktop** (conflict badge in the menu bar / system tray)
2. `GET /w/<name>/readyz` (`watch.conflicts` for synced folders, `peer_sync.conflicts` for `PeerMirror`, each with a matching `watch_conflicts` / `peer_conflicts` notice)
3. `escurel doctor --format table`
4. `escurel ui` (Conflicts view)
5. VS Code (**Sync Conflicts** tree view)

### Step-by-Step Conflict Triage

1. **List active conflicts:** Run `escurel doctor --format table` (or open the Sync Conflicts view in VS Code / `escurel ui` / `/escurel:sync-check`).
2. **Diff the conflict copy against the canonical page:** Open both `<name>.md` and its conflict file side by side (in VS Code's diff viewer or `diff -u`).
3. **Merge retained edits into the canonical file:** Edit the canonical page in your editor—or via MCP `update_page` supplying the current `base_sha256` from `expand`—so all kept changes live in one file.
4. **Remove the conflict copy:** Delete the conflict file once merged. The local folder watcher detects the deletion and clears the conflict notice automatically.
5. **Verify clean status:** Re-run `escurel doctor --format table` (or check `GET /w/<name>/readyz`) and confirm `watch.conflicts` and `peer_sync.conflicts` are empty and the `watch_conflicts` / `peer_conflicts` notices are gone.

## Next Steps

- Review canonical OS app-data vs `~/Escurel` paths: [Solo Local Mode (`ESCUREL_MODE=local`)](/deploy/local-mode/)
- Protect canonical files with scheduled backups: [Backups, Restore & Self-Healing DuckDB](/guides/backups-and-recovery/)
- Resolve conflicts visually in VS Code or `escurel ui`: [Escurel Desktop, VS Code Extension & TUI](/deploy/vscode-and-tui/)
