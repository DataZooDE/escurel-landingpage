---
title: Workspaces & Solo Multi-Device Sync
description: "Run multiple workspaces in ~/Escurel and sync your laptops cleanly via OneDrive, Google Drive, Dropbox, Obsidian, or PeerMirror with conflict safety."
---

Escurel lets **Solo (1 person)** users run multiple isolated workspaces on a single laptop and sync canonical plain-Markdown files across all of their own devices (macOS, Windows, and Linux) via **OneDrive, Google Drive, Dropbox, Obsidian, or `PeerMirror`** — with zero central server and zero hidden files polluting your synced folder.

:::tip[Sharing with a Team & Department (2–25 people)?]
For multi-person collaboration, we recommend **[Hosted Escurel Cloud](/deploy/hosted-team/)**: you get managed shared workspaces, owner-approval diff queues, SSO/OIDC, and zero sync-conflict operations without managing a server. Small teams that prefer DIY infrastructure can still share a cloud folder (`--sync-dir`) or run a self-hosted bridge if needed.
:::

## Named workspaces on one daemon

A single local daemon (`escurel-server --local`) serves every configured workspace on distinct URL prefixes (`/w/<name>/mcp` and `/w/<name>/readyz`), while each visible folder under `~/Escurel/<workspace>/` stays clean plain Markdown plus `blobs/`:

```sh
# List configured workspaces
escurel workspace list --format table

# Add a second workspace synced across your own laptops via OneDrive
escurel workspace add work --pack personal-kb --sync-dir ~/OneDrive/Escurel/work

# Switch the default active workspace
escurel workspace use work

# Remove a workspace from config.toml (add --purge to also delete local files)
escurel workspace remove scratch
```

Target a specific workspace on any CLI command without changing the default:

```sh
escurel --workspace personal search "tax receipts"
ESCUREL_WORKSPACE=work escurel search "Q4 roadmap"
```

You can also switch active workspaces in one click from the **Escurel Tray popover**, inside `escurel ui`, or via the VS Code extension's Workspace Switcher.

## Choosing the right sync or hosting option

| Scope | Strategy | Central server? | Best for |
|---|---|---|---|
| **Solo · Multi-Device** | **Synced folder (`--sync-dir`)** — OneDrive, Google Drive, Dropbox, iCloud, or Obsidian | None | Syncing your own laptops and desktops when a desktop sync client is already installed |
| **Solo · Multi-Device** | **Ownerless Cloud API (`PeerMirror`)** — `escurel mirror login onedrive\|gdrive` | None | Syncing your own Linux or headless machines without installing a desktop sync client |
| **Team & Department (2–25)** | **[Hosted Escurel Cloud](/deploy/hosted-team/)** *(Recommended)* | Managed EU Cloud | Shared team workspaces, owner-approval diff queues, SSO/OIDC, zero sync-conflict ops |
| **Organisation (Multi-team)** | **[Self-Hosted Server Mode](/deploy/server-mode/)** (`ESCUREL_MODE=server`) | Self-hosted | Multi-team OIDC RBAC, event inbox cascades, S3/GCS/DuckLake, live SQL/SAP connectors |

## Strategy A — Clean synced folder (OneDrive, Google Drive, Dropbox, Obsidian)

Point a workspace at any folder synced by your desktop cloud drive client — or let the `escurel-setup` skill (*"Set up Escurel for me"*) detect your existing OneDrive, Google Drive, iCloud, or Obsidian folder automatically:

```sh
escurel init --workspace personal --pack personal-kb --sync-dir ~/OneDrive/Escurel/personal

# Or add a second synced workspace later:
escurel workspace add research --pack project-memory --sync-dir ~/Google\ Drive/My\ Drive/Escurel/research
```

Why this stays clean and corruption-free across devices:

- **Zero hidden clutter:** Inside `~/Escurel/<workspace>/` (or `--sync-dir`), Escurel writes **only** canonical `markdown/` and `blobs/`. Derived indexes (`escurel.duckdb` and WAL files), `config.toml`, `server.lock`, `0600` bearer tokens, OAuth credentials, and cached binaries live strictly in your OS-local app data directory (`~/Library/Application Support/escurel/`, `~/.local/share/escurel/`, or `%LOCALAPPDATA%\escurel\`).
- **Live cross-platform watcher:** Local mode watches your synced folder via native OS file events (`notify`), debounces bursts, and automatically re-indexes edits synced down from your other devices.
- **No DuckDB corruption:** Because `escurel.duckdb` never enters the synced folder, two laptops can never corrupt each other's database.

## Strategy B — Ownerless `PeerMirror` Cloud API (RFC 8628)

If you want multi-device sync on Linux or a headless workstation without running a desktop sync client, Escurel talks directly to **personal OneDrive** (Microsoft Graph) and **Google Drive My Drive** using RFC 8628 device-code OAuth:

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

Run `escurel mirror login` on each of your devices pointing at the same cloud folder with a distinct `--device-name`. Preview without running OAuth or editing `config.toml` using `--dry-run`.

Key properties:

- **Strict local secret storage:** OAuth tokens stay strictly inside OS-local `0700` / `0600` storage — never inside the synced folder or `escurel backup` archives.
- **Content-hashed sync:** Local writes push their SHA-256 content hash to the remote folder; deletions propagate cleanly; background pulls fetch peer updates every `--sync-secs` seconds (default `30`).
- **National cloud / test overrides:** Optional `--device-code-url`, `--token-url`, and `--api-base` flags let you target sovereign or test endpoints.

:::caution[Organisation server guardrail]
`ESCUREL_MIRROR_MODE=peer` is permitted **only** in `ESCUREL_MODE=local`. Self-hosted `ESCUREL_MODE=server` deployments refuse `peer` mirror mode at boot to preserve single-owner `StoreMirror` invariants.
:::

## Visible conflict resolution

Neither multi-device sync mode silently drops concurrent offline edits:

- **Desktop sync clients** create OS conflict copies (such as `note-LAPTOP-A.md` or `note (conflicted copy ...).md`).
- **`PeerMirror`** saves concurrent remote revisions alongside the canonical file as `<name>.conflict-<device>-<timestamp>.md`.

Escurel surfaces detected conflicts in five places:

1. **Escurel Desktop Tray popover** (sync conflict badge & direct jump)
2. `GET /w/<name>/readyz` (`components.sync_conflicts`)
3. `escurel doctor --format table`
4. `escurel ui` (Conflicts view)
5. VS Code (**Sync Conflicts** tree view)

### Resolving a conflict safely

1. Inspect the conflict file alongside its canonical page (via the Tray alert, VS Code, `escurel ui`, or `/escurel:sync-check` in Claude Code / Codex).
2. Merge any changes you want to keep into the canonical page (using `update_page` with `base_sha256`, or your editor).
3. Delete the conflict copy once merged. The folder watcher clears the conflict notice automatically.

## Next steps

- Ready to collaborate across 2–25 people without sync conflicts? Explore [Hosted Escurel Cloud (Team & Department)](/deploy/hosted-team/)
- Protect canonical files with scheduled snapshots: [Backups & recovery](/guides/backups-and-recovery/)
- Review conflicts visually in your editor or terminal: [Desktop Tray, VS Code Extension & TUI](/deploy/vscode-and-tui/)
