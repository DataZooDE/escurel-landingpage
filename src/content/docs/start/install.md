---
title: Install Escurel (AI Clients, Desktop & CLI)
description: "Install Escurel via Claude Desktop, Claude Code, or Codex plugins, or install Escurel Desktop and CLI via Homebrew, WinGet, uvx, or source."
---

Choose the entry point matching your workflow. Every Solo install writes the same canonical `~/Escurel/<workspace>/` Markdown layout, ships the `personal-kb` and `project-memory` starter packs (`escurel init` seeds `personal-kb` by default; pass `--pack project-memory` for the 15-skill pack), and bundles the embedded VS Code `.vsix` extension.

## Install decision table

| If you use... | Recommended path | Command / artifact | Result |
|---|---|---|---|
| **Claude Desktop** | Path A · Extension | `escurel.mcpb` ([GitHub Releases](https://github.com/DataZooDE/escurel/releases)) | Installs desktop extension; opens folder picker for `~/Escurel` |
| **Claude Code** | Path A · Plugin | `/plugin marketplace add DataZooDE/escurel` then `/plugin install escurel@escurel` | Self-bootstraps binary, initializes `~/Escurel/personal/`, starts Escurel Desktop |
| **Codex (CLI & Desktop)** | Path A · Plugin | `codex plugin marketplace add DataZooDE/escurel` then `codex plugin add escurel` | Self-bootstraps binary, initializes `~/Escurel/personal/`, starts Escurel Desktop |
| **macOS (Apple Silicon)** | Path B · Desktop & CLI | `brew install --cask datazoode/tap/escurel` | Installs Escurel Desktop, `escurel`, and `escurel-server` (`.dmg` also available) |
| **Windows (`amd64`)** | Path B · Desktop & CLI | `winget install DataZoo.Escurel` | Installs Escurel Desktop, `escurel`, and `escurel-server` (`.msi` / Scoop also available) |
| **Linux (`amd64`)** | Path B · Desktop & CLI | `brew install datazoode/tap/escurel` | Installs Escurel Desktop + CLI (`.AppImage` / `.deb`; headless fallback) |
| **Zero-install CLI** | Path B · Ephemeral | `uvx escurel --version` | Runs `escurel` without a permanent package install |
| **Team & Department (2–25)** | Hosted (Early Access) | [Hosted Escurel Cloud](/deploy/hosted-team/) | Managed EU/Frankfurt workspaces, SSO/OIDC, owner approval queues |
| **Organisation (Multi-team)** | Self-Hosted Server | [Organisation Server Mode](/deploy/server-mode/) | `ESCUREL_MODE=server` via Docker Compose or systemd |

## Path A — AI client extensions & plugins

### Claude Desktop (`escurel.mcpb`)

Download `escurel.mcpb` from [GitHub Releases](https://github.com/DataZooDE/escurel/releases), double-click it (or drag into **Settings → Extensions**), and confirm `~/Escurel` in the native folder picker. It runs on Claude Desktop's extension runtime with no terminal steps and exposes the 10-tool `< 8 KB` `personal` MCP profile.

### Claude Code

```text
/plugin marketplace add DataZooDE/escurel
/plugin install escurel@escurel
```

### Codex (CLI & Desktop)

```sh
codex plugin marketplace add DataZooDE/escurel
codex plugin add escurel
```

On first use, both plugins fetch the matching release binary, verify its digest against `SHA256SUMS`, initialize `~/Escurel/personal/`, and launch Escurel Desktop. After installing, ask the client to set up Escurel or run `/escurel:setup` (the `escurel-setup` plugin skill) to detect sync folders, connect other AI clients, and run `escurel doctor` — see [Claude Code & Codex plugins](/guides/claude-code-plugin/) for launcher and plugin skill details.

## Path B — Escurel Desktop & CLI

Install **Escurel Desktop** (menu-bar / system-tray app), `escurel`, and `escurel-server` directly:

### macOS (`arm64`)

```sh
brew install --cask datazoode/tap/escurel
escurel --version
```

A signed, notarized `.dmg` is also published on [GitHub Releases](https://github.com/DataZooDE/escurel/releases).

### Windows (`amd64`)

```powershell
winget install DataZoo.Escurel
escurel --version
```

Signed `.msi` installers are on GitHub Releases. Scoop fallback:

```powershell
scoop bucket add datazoode https://github.com/DataZooDE/scoop-bucket
scoop install escurel
```

### Linux (`amd64`)

```sh
brew install datazoode/tap/escurel
escurel --version
```

`.AppImage` and `.deb` packages are also on GitHub Releases. On headless machines, WSL, and SSH sessions without a display server, Escurel runs `escurel-server --local` and `escurel ui` directly.

### Zero-install CLI (`uvx`)

```sh
uvx escurel --version
uvx escurel init --pack personal-kb
```

For Escurel Desktop controls alongside the VS Code extension and `escurel ui` TUI, see [Escurel Desktop, VS Code & TUI](/deploy/vscode-and-tui/). For the canonical `~/Escurel/<workspace>/` vs. OS app-data layout and per-OS config paths, see [Solo Local Mode](/deploy/local-mode/).

## Platform & runtime compatibility

This table is the single reference for pinned runtime versions across Escurel releases:

| Component | Requirement / Pin | Notes |
|---|---|---|
| **Embedded index engine** | DuckDB 2.0.1 (`libduckdb`) | Bundled in release packages; downloaded automatically during source builds |
| **Prebuilt binary targets** | `macos-arm64`, `windows-amd64`, `linux-amd64` | Signed GitHub Releases with `SHA256SUMS` verification |
| **VS Code extension** | VS Code `≥ 1.104` | Embedded `.vsix` installed offline via `escurel connect vscode` |
| **Source build toolchain** | Rust `≥ 1.91` | Workspace MSRV declared in `Cargo.toml` |

## Build from source

```sh
git clone https://github.com/DataZooDE/escurel.git
cd escurel
cargo build --release -p escurel-cli -p escurel-server
```

`libduckdb` downloads automatically during compilation. Binaries land in `target/release/escurel` and `target/release/escurel-server`.

## Next steps

- [Solo Quickstart](/start/quickstart/) — initialize `~/Escurel/personal/`, verify health, and run `search → resolve → expand`.
- [Connect AI clients & MCP](/guides/mcp-and-clients/) — wire ChatGPT, Copilot, Cursor, VS Code, or custom MCP clients.
- [Deployment tiers](/deploy/) — compare Solo, Hosted Team & Department, and Self-Hosted Organisation.
