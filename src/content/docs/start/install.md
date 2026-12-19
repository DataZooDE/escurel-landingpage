---
title: Install Escurel (macOS, Windows, Linux, Docker)
description: Install Escurel via Homebrew, Windows Scoop, signed GitHub archives, Docker Compose, or Rust source with bundled DuckDB 2.0.1 and VS Code extension.
---

Escurel ships as a self-contained pair of binaries (`escurel` CLI and `escurel-server`) with **DuckDB 2.0.1 (`libduckdb`)**, the **`personal-kb` and `project-memory` starter packs**, and the matching **VS Code `.vsix` extension** embedded right inside `escurel`. No Docker is required for local use.

## Supported platforms at a glance

| Platform | Architecture | Recommended install |
|---|---|---|
| **macOS** | Apple Silicon (`arm64`) | Homebrew or signed & notarized `macos-arm64.tar.gz` |
| **Linux** | `amd64` | Homebrew or `linux-amd64.tar.gz` |
| **Windows** | `amd64` | Scoop or `windows-amd64.zip` |
| **Docker** | `amd64` | `deploy/compose/docker-compose.yml` (team/enterprise server) |
| **Source** | Any supported Rust target | `cargo build --release -p escurel-cli -p escurel-server` (Rust ≥ 1.91) |

:::note[Platform coverage]
Prebuilt desktop archives cover `macos-arm64`, `linux-amd64`, and `windows-amd64`. On Intel macOS or Linux `arm64`, build from source using Cargo (instructions below).
:::

## macOS (Apple Silicon) & Linux (`amd64`) — Homebrew

```sh
brew install datazoode/tap/escurel
```

Verify the installation:

```sh
escurel --version
```

Optional: run `escurel-server --local` as a Homebrew background service:

```sh
brew services start escurel
```

## Windows (`amd64`) — Scoop

```powershell
scoop bucket add datazoode https://github.com/DataZooDE/scoop-bucket
scoop install escurel
```

Verify the installation:

```powershell
escurel --version
```

## GitHub Release archives

Download the matching archive from [GitHub Releases](https://github.com/DataZooDE/escurel/releases):

- `macos-arm64.tar.gz` (signed and notarized)
- `linux-amd64.tar.gz`
- `windows-amd64.zip`

Each archive is self-contained and includes:

- `escurel` (CLI, stdio MCP bridge, and `escurel ui` TUI, with the matching VS Code `.vsix` embedded inside)
- `escurel-server` (local daemon and enterprise server binary)
- `libduckdb` (`.dylib` / `.so` / `.dll`) for DuckDB 2.0.1
- `packs/` containing the bundled `personal-kb` and `project-memory` starter packs

Unpack the archive, **keep the directory contents together** so `escurel`, `escurel-server`, `libduckdb`, and `packs/` stay co-located, and add the unpacked directory to your `PATH`.

## Docker Compose (team & enterprise server)

For multi-tenant server deployments (`ESCUREL_MODE=server`), clone the repository and start the Compose stack:

```sh
git clone https://github.com/DataZooDE/escurel.git
cd escurel/deploy/compose
docker compose up -d --build
```

See [Server mode](/deploy/server-mode/) for OIDC RBAC, TLS termination, storage backends, and systemd deployment.

## Build from source (Rust ≥ 1.91)

```sh
git clone https://github.com/DataZooDE/escurel.git
cd escurel
cargo build --release -p escurel-cli -p escurel-server
```

`libduckdb` downloads automatically during the build. The compiled binaries land in `target/release/escurel` and `target/release/escurel-server`.

## Optional: Claude Code plugin

If you use Claude Code, install the official plugin marketplace entry after installing the `escurel` binary:

```text
/plugin marketplace add DataZooDE/escurel
/plugin install escurel@escurel
```

See the [Claude Code plugin guide](/guides/claude-code-plugin/) for all 6 skills, 6 slash commands, and dual-mode `.mcp.json` configuration.

## Next steps

- Start your first local workspace in three minutes: [3-minute quickstart](/start/quickstart/)
- Configure Gemini, OpenAI, or OpenRouter embeddings: [Embeddings & search](/guides/embeddings-and-search/)
