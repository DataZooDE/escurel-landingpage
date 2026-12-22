---
title: Packages, Compatibility & Source
description: "Escurel package installers (.dmg, .msi, Scoop, .AppImage, .deb, uvx), pinned runtime compatibility (DuckDB 2.0.1, VS Code, Rust), and source builds."
---

For the fastest Solo setup, start with the [Solo Quickstart](/start/quickstart/). This page lists all package formats, alternate OS installers, pinned runtime versions, and source build steps.

Every Solo package ships the same canonical `~/Escurel/<workspace>/` layout, bundles the `personal-kb` and `project-memory` starter packs (`escurel init` seeds `personal-kb` by default; pass `--pack project-memory` for the 15-skill pack), and embeds the VS Code `.vsix` extension.

## Package & distribution matrix

| Platform / target | Primary channel | Alternate / notes |
|---|---|---|
| **Claude Desktop** | `escurel.mcpb` ([GitHub Releases](https://github.com/DataZooDE/escurel/releases)) | Native folder picker for `~/Escurel`; see [Solo Quickstart](/start/quickstart/) |
| **Claude Code & Codex** | Official marketplace plugins | Self-bootstrapping with `SHA256SUMS`; see [Claude Code & Codex plugins](/guides/claude-code-plugin/) |
| **macOS (`arm64`, `amd64`)** | `brew install --cask datazoode/tap/escurel` *(Apple Silicon)* | Signed, notarized `.dmg` on GitHub Releases for both architectures |
| **Windows (`amd64`)** | `winget install DataZoo.Escurel` | Signed `.msi` on GitHub Releases; Scoop bucket fallback |
| **Linux (`amd64`)** | `brew install datazoode/tap/escurel` | `.AppImage` / `.deb`; headless daemon + `escurel ui` fallback |
| **Linux (`arm64`)** | CLI/server `.tar.gz` on [GitHub Releases](https://github.com/DataZooDE/escurel/releases) | No Escurel Desktop bundle (`.AppImage` / `.deb`); use the headless daemon + `escurel ui` |
| **Ephemeral CLI** | `uvx escurel --version` | No permanent package install |
| **Team & Department (2–25)** | [Hosted Escurel Cloud](/deploy/hosted-team/) | Managed EU/Frankfurt workspaces (Early Access) |
| **Organisation (Multi-team)** | [Organisation Server Mode](/deploy/server-mode/) | `ESCUREL_MODE=server` via Docker Compose or systemd |

## Alternate OS installers

### macOS (`arm64` and `amd64`)

Download the signed, notarized `.dmg` for your architecture from [GitHub Releases](https://github.com/DataZooDE/escurel/releases) or, on Apple Silicon, install via Homebrew Cask:

```sh
brew install --cask datazoode/tap/escurel
escurel --version
```

### Windows (`amd64`)

Download the signed `.msi` from [GitHub Releases](https://github.com/DataZooDE/escurel/releases), install via WinGet (`winget install DataZoo.Escurel`), or use the Scoop bucket fallback:

```powershell
scoop bucket add datazoode https://github.com/DataZooDE/scoop-bucket
scoop install escurel
escurel --version
```

### Linux (`amd64`)

Download `.AppImage` or `.deb` packages from [GitHub Releases](https://github.com/DataZooDE/escurel/releases) or install via Homebrew (`brew install datazoode/tap/escurel`). On headless machines, WSL, and SSH sessions without a display server, Escurel runs `escurel-server --local` and `escurel ui` directly.

### Linux (`arm64`)

Download the `linux-arm64` `.tar.gz` from [GitHub Releases](https://github.com/DataZooDE/escurel/releases). It contains the CLI and server only; there is no Desktop bundle for this target.

### Ephemeral CLI (`uvx`)

```sh
uvx escurel --version
uvx escurel init --pack personal-kb
```

For Escurel Desktop controls alongside the VS Code extension and `escurel ui` TUI, see [Escurel Desktop, VS Code & TUI](/deploy/vscode-and-tui/) and the [Desktop visual tour](/guides/desktop-ui/). For the canonical `~/Escurel/<workspace>/` vs. OS app-data layout and per-OS config paths, see [Solo Local Mode](/deploy/local-mode/).

## Platform & runtime compatibility

This table is the single reference for pinned runtime versions across Escurel releases:

| Component | Requirement / Pin | Notes |
|---|---|---|
| **Embedded index engine** | DuckDB 2.0.1 (`libduckdb`) | Bundled in release packages; downloaded automatically during source builds |
| **Prebuilt CLI/server targets** | `macos-arm64`, `macos-amd64`, `windows-amd64`, `linux-amd64`, `linux-arm64` | GitHub Releases with `SHA256SUMS` checksum verification |
| **Escurel Desktop bundles** | `macos-arm64`, `macos-amd64`, `windows-amd64`, `linux-amd64` | `linux-arm64` ships as CLI/server `.tar.gz` only |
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

- [Solo Quickstart](/start/quickstart/) — install, verify `~/Escurel/personal/`, and run `search → resolve → expand`.
- [Connect AI clients & MCP](/guides/mcp-and-clients/) — wire ChatGPT, Copilot, Cursor, VS Code, or custom MCP clients.
- [Deployment tiers](/deploy/) — compare Solo, Hosted Team & Department, and Self-Hosted Organisation.
