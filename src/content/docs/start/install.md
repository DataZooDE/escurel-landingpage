---
title: Install Escurel (AI Apps, Desktop Tray, CLI)
description: "Install Escurel inside Claude Desktop, Claude Code, or Codex in one step, or run the Desktop Tray app and CLI on macOS, Windows, Linux, or via uvx."
---

Choose the entry point that matches how you work today: **install directly inside your AI app** with zero separate setup, or **install Escurel Desktop (Tauri Tray App) & CLI** across macOS, Windows, and Linux. Every path writes the exact same clean plain-Markdown files under `~/Escurel/<workspace>/` and bundles **DuckDB 2.0.1 (`libduckdb`)**, the **`personal-kb` and `project-memory` starter packs**, and the embedded **VS Code `.vsix` extension**.

Deploying for a team or organisation? See [Hosted Escurel Cloud (Team & Department)](/deploy/hosted-team/) or [Organisation Self-Hosted Server Mode](/deploy/server-mode/).

## Path A — Install inside your AI app (zero separate install)

Start straight from the AI harness you already use — no manual binary download, no Docker, and no server boilerplate.

### Claude Desktop (`escurel.mcpb` — 1-click Desktop Extension)

1. Download **`escurel.mcpb`** from [GitHub Releases](https://github.com/DataZooDE/escurel/releases).
2. **Double-click** `escurel.mcpb` or drag it into Claude Desktop under **Settings → Extensions**.
3. Confirm your workspace folder in Claude Desktop's **native Folder Picker** (defaults to `~/Escurel`).

`escurel.mcpb` runs on Claude Desktop's built-in extension runtime with **zero terminal steps** and immediately exposes Escurel's `< 8 KB` 10-tool `personal` MCP profile.

### Claude Code

Inside Claude Code, add the official marketplace and install the Escurel plugin:

```text
/plugin marketplace add DataZooDE/escurel
/plugin install escurel@escurel
```

On first use, the plugin **self-bootstraps** the signed GitHub Release binary with `SHA256SUMS` verification into OS app data, automatically initializes `~/Escurel/personal` with the `personal-kb` pack, and starts the Escurel tray icon.

### Codex (CLI & Desktop app)

Install the official Escurel plugin in Codex:

```sh
codex plugin marketplace add DataZooDE/escurel
codex plugin add escurel
```

Just like the Claude Code plugin, first use self-bootstraps the signed GitHub Release binary with `SHA256SUMS` verification, auto-initializes `~/Escurel/personal`, and launches the Escurel tray icon.

### Agent-native setup (`escurel-setup` / `/escurel:setup`)

Once installed in Claude Desktop, Claude Code, or Codex, tell your agent:

> **"Set up Escurel for me"** *(or run `/escurel:setup`)*

The `escurel-setup` skill interviews you in **3 quick questions**, detects existing cloud sync folders (**OneDrive, Google Drive, iCloud, Obsidian**) and installed AI clients (**Claude Desktop, Claude Code, Codex, VS Code**), wires them up automatically, verifies health with `escurel doctor`, and ingests your first folder.

## Path B — Install Escurel Desktop (Tauri Tray App) & CLI

Prefer a standalone desktop installer or CLI-first setup? Install **Escurel Desktop** — a cross-platform **Tauri v2 Menu Bar / System Tray companion** plus the `escurel` CLI and `escurel-server` daemon.

### Supported platforms at a glance

| Platform | Architecture | Recommended install | Also available |
|---|---|---|---|
| **macOS** | Apple Silicon (`arm64`) | `brew install --cask datazoode/tap/escurel` | Signed & notarized `.dmg` |
| **Windows** | `amd64` | `winget install DataZoo.Escurel` | Signed `.msi` · Scoop fallback |
| **Linux** | `amd64` | `brew install datazoode/tap/escurel` | `.AppImage` · `.deb` *(graceful headless daemon fallback)* |
| **Zero-install CLI** | macOS / Linux / Windows | `uvx escurel` | Runs without permanent install |
| **Source** | Any supported Rust target | `cargo build --release -p escurel-cli -p escurel-server` | Rust ≥ 1.91 |

### macOS (Apple Silicon)

Install the Escurel Desktop Tray app and CLI via Homebrew Cask (or download the signed `.dmg` from [GitHub Releases](https://github.com/DataZooDE/escurel/releases)):

```sh
brew install --cask datazoode/tap/escurel
```

Verify the CLI is ready:

```sh
escurel --version
```

### Windows (`amd64`)

Install via WinGet (or download the signed `.msi` installer from [GitHub Releases](https://github.com/DataZooDE/escurel/releases)):

```powershell
winget install DataZoo.Escurel
```

Prefer Scoop? Use the Scoop bucket fallback:

```powershell
scoop bucket add datazoode https://github.com/DataZooDE/scoop-bucket
scoop install escurel
```

Verify the installation:

```powershell
escurel --version
```

### Linux (`amd64`)

Install via Homebrew or grab the `.AppImage` or `.deb` package from [GitHub Releases](https://github.com/DataZooDE/escurel/releases):

```sh
brew install datazoode/tap/escurel
```

On desktop sessions, Escurel launches the System Tray companion. On headless workstations, WSL, or SSH servers without a display server, Escurel falls back cleanly to the local background daemon (`escurel-server --local`) and `escurel ui`.

### Zero-install CLI (`uvx`)

Try or script Escurel without installing a permanent package:

```sh
uvx escurel --version
uvx escurel init --pack personal-kb
```

### What the Tauri v2 Menu Bar / System Tray app includes

Escurel Desktop delivers a 1Password / Dropbox-style slim setup wizard and quiet status popover wrapping the CLI:

- **Live status dot:** See at a glance that the local daemon and index are healthy.
- **Workspace switcher:** Jump between `personal`, `work`, or synced workspaces on `/w/<name>/mcp`.
- **Open `~/Escurel`:** Jump straight to your plain `.md` and `blobs/` folders in Finder, Explorer, or Files.
- **1-click AI app connectors:** Wire up Claude Desktop, Claude Code, Codex, and VS Code without hand-editing JSON.
- **Sync conflicts, backup & doctor:** Surface sync conflict copies immediately, trigger backups, run `escurel doctor`, and toggle login autostart.

See [Desktop Tray, VS Code Extension & TUI](/deploy/vscode-and-tui/) for how the Tray app, VS Code, and `escurel ui` complement each other.

## Clean folder split on disk

Regardless of whether you install via Path A or Path B, Escurel enforces a strict split between your portable files and machine-local runtime state:

| Layer | Location | Contents |
|---|---|---|
| **Visible workspace folder** | `~/Escurel/<workspace>/` | **Only** plain `.md` files (`markdown/skills/`, `markdown/instances/`) and `blobs/` — zero hidden clutter. |
| **OS app data directory** | macOS `~/Library/Application Support/escurel/` · Linux `~/.local/share/escurel/` & `~/.config/escurel/` · Windows `%LOCALAPPDATA%\escurel\` & `%APPDATA%\escurel\` | `config.toml`, `0600` bearer token, `server.lock`, `escurel.duckdb`, and cached signed binaries. |

## Team & Department or Organisation deployment

- **Team & Department (2–25 people — Recommended):** Skip self-hosting and start with managed shared workspaces, owner-approval diff queues, SSO/OIDC, and EU/Frankfurt hosting on [Hosted Escurel Cloud](/deploy/hosted-team/).
- **Organisation (Multi-team — Self-Hosted Custom):** Deploy `ESCUREL_MODE=server` with Docker Compose or systemd:

```sh
git clone https://github.com/DataZooDE/escurel.git
cd escurel/deploy/compose
docker compose up -d --build
```

See [Organisation — Self-Hosted Server Mode](/deploy/server-mode/) for OIDC RBAC, TLS termination, S3/GCS, DuckLake, and systemd units.

## Build from source (Rust ≥ 1.91)

```sh
git clone https://github.com/DataZooDE/escurel.git
cd escurel
cargo build --release -p escurel-cli -p escurel-server
```

`libduckdb` downloads automatically during the build. The compiled binaries land in `target/release/escurel` and `target/release/escurel-server`.

## Next steps

- Follow the end-to-end Solo walkthrough: [3-minute Solo quickstart](/start/quickstart/)
- Explore all 6 skills and 6 slash commands: [Claude Code & Codex plugins](/guides/claude-code-plugin/)
- Configure Gemini, OpenAI, or OpenRouter hybrid search: [Embeddings & search](/guides/embeddings-and-search/)
