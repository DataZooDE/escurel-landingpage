---
title: Workspaces, Multi-Device & Team Sync
description: Run isolated workspaces on /w/<name>/mcp and sync plain Markdown via OneDrive, Google Drive, or ownerless PeerMirror APIs with visible conflict safety.
---

Escurel supports multiple isolated workspaces on a single machine and lets solo power users (across macOS, Windows, and Linux) and small teams (2–15 co-workers) sync canonical Markdown and uploaded documents **without running a central server** and **without polluting synced folders**.

## Named workspaces on one daemon

A single local daemon (`escurel-server --local`) serves all configured workspaces on distinct URL prefixes (`/w/<name>/mcp` and `/w/<name>/readyz`):

```sh
# List configured workspaces
escurel workspace list --format table

# Add a second workspace (e.g., team KB in OneDrive)
escurel workspace add team --pack personal-kb --sync-dir ~/OneDrive/Escurel-Team

# Switch the default active workspace
escurel workspace use team

# Remove a workspace from config.toml (add --purge to also delete local files)
escurel workspace remove scratch
```

Target a specific workspace on any CLI command without changing the default:

```sh
escurel --workspace personal search "tax receipts"
ESCUREL_WORKSPACE=team escurel search "Q4 roadmap"
```

You can also switch workspaces interactively inside `escurel ui` and the VS Code extension's Workspace Switcher.

## Choosing a sync strategy

| Strategy | Setup | Central server? | Best for |
|---|---|---|---|
| **Local synced folder** (`--sync-dir`) | OneDrive, Google Drive Desktop, Dropbox, or Obsidian Sync + `escurel init --sync-dir <path>` | None | Devices that already run a desktop sync client |
| **Ownerless Cloud API (`PeerMirror`)** | `escurel mirror login onedrive` or `escurel mirror login gdrive` | None | Linux / headless machines, or teams without desktop sync clients |
| **Team Server (`ESCUREL_MODE=server`)** | Docker / systemd ([Server mode](/deploy/server-mode/)) | Yes | Teams > 15 people, OIDC RBAC, real-time Loro CRDT co-editing, `autonomy: review` approval queues |

## Strategy A — Clean local synced folder (OneDrive, Google Drive, Obsidian)

Point a workspace at any folder synced by your desktop cloud drive client:

```sh
escurel init --workspace personal --pack personal-kb --sync-dir ~/OneDrive/Escurel

# Or add a shared team folder to an existing setup:
escurel workspace add team --pack personal-kb --sync-dir ~/OneDrive/Shared/TeamKB
```

Why this stays clean and corruption-free:

- **Zero hidden clutter:** Inside `--sync-dir`, Escurel writes **only** canonical `markdown/` and `blobs/`. Derived indexes (`escurel.duckdb` and WAL files), `server.lock`, bearer tokens, and OAuth credentials live strictly in your OS-local app data directory (`~/.local/share/escurel/`, `~/Library/Application Support/escurel/`, or `%LOCALAPPDATA%\escurel\`).
- **Live cross-platform watcher:** In local mode, Escurel watches `--sync-dir` via native OS file events (`notify`), debounces bursts, and automatically re-indexes edits synced down from your other devices or teammates.
- **No DuckDB corruption:** Because `.duckdb` is never placed inside the synced folder, two machines can never corrupt each other's database.

## Strategy B — Ownerless PeerMirror Cloud API (RFC 8628)

If you do not want a desktop sync client (for example on Linux or a headless workstation), Escurel talks directly to **personal OneDrive** (Microsoft Graph) and **Google Drive My Drive** using RFC 8628 device-code OAuth:

```sh
# Personal OneDrive
escurel mirror login onedrive \
  --folder "Escurel/PersonalKB" \
  --client-id "<azure-public-client-id>" \
  --device-name "macbook-pro" \
  --sync-secs 30

# Google Drive (My Drive)
escurel mirror login gdrive \
  --folder "Escurel/TeamKB" \
  --client-id "<google-oauth-client-id>" \
  --device-name "linux-desktop" \
  --sync-secs 30
```

Run `escurel mirror login` on each device pointing at the same cloud folder with a distinct `--device-name`. Preview without running OAuth or editing `config.toml` using `--dry-run`.

Key properties:

- **Strict local secret storage:** OAuth tokens stay strictly inside OS-local `0700` / `0600` storage — never inside the synced folder or `escurel backup` archives.
- **Content-hashed sync:** Local writes push their SHA-256 content hash to the remote folder; deletions propagate cleanly; background pulls fetch peer updates every `--sync-secs` seconds (default `30`).
- **National cloud / test overrides:** Optional `--device-code-url`, `--token-url`, and `--api-base` flags let you point at sovereign or test endpoints.

:::caution[Enterprise guardrail]
`ESCUREL_MIRROR_MODE=peer` is permitted **only** in `ESCUREL_MODE=local`. Enterprise `ESCUREL_MODE=server` deployments refuse `peer` mirror mode at boot to preserve single-owner `StoreMirror` invariants.
:::

## Visible conflict resolution

Neither sync mode silently drops concurrent edits:

- **Desktop sync clients** create OS conflict copies (such as `note-LAPTOP-A.md` or `note (conflicted copy ...).md`).
- **`PeerMirror`** saves concurrent remote revisions alongside the canonical file as `<name>.conflict-<device>-<timestamp>.md`.

Escurel surfaces all detected conflicts in four places:

1. `GET /w/<name>/readyz` (`components.sync_conflicts`)
2. `escurel doctor --format table`
3. `escurel ui` (Conflicts view)
4. VS Code (**Sync Conflicts** tree view)

### Resolving a conflict safely

1. Inspect the conflict file alongside its canonical page (in VS Code, `escurel ui`, or via `/escurel:sync-check` in Claude Code).
2. Merge any changes you want to keep into the canonical page (using `update_page` with `base_sha256`, or your editor).
3. Delete the conflict copy once merged. The folder watcher clears the conflict notice automatically.

## Next steps

- Protect canonical files with scheduled snapshots: [Backups & recovery](/guides/backups-and-recovery/)
- Review conflicts visually in your editor or terminal: [VS Code & TUI](/deploy/vscode-and-tui/)
