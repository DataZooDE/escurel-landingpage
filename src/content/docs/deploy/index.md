---
title: "Deployment Modes: Local vs Team Server"
description: "Choose the right Escurel runtime: zero-Docker laptop mode, clean OneDrive or Google Drive team sync, or a multi-tenant enterprise server with OIDC RBAC."
---

The exact same `escurel-server` binary scales from a solo developer laptop to a multi-tenant enterprise gateway. Your canonical `markdown/` files, typed skill contracts, and `[[wikilinks]]` stay identical across every stage — only the runtime boundary, auth, and sync mechanism change.

## Side-by-Side Comparison

| Dimension | Local Solo (`ESCUREL_MODE=local`) | Small Team (2–15 People) | Enterprise Server (`ESCUREL_MODE=server`) |
|---|---|---|---|
| **Setup time** | ~3 minutes (`init` → `up` → `connect`) | Add `--sync-dir` or `mirror login` | Docker Compose, systemd, or Kamal/cloud VM |
| **Docker required?** | No | No | Recommended (`Dockerfile` + Compose) |
| **Network listener** | `127.0.0.1:8080` (loopback-only guard) | `127.0.0.1:8080` per device | `0.0.0.0:8080` behind TLS / reverse proxy |
| **Workspaces / Tenancy** | Multi-workspace `/w/<name>/mcp` | Shared synced workspace per folder/drive | Single-tenant or multi-tenant gateway (`ESCUREL_TENANT`) |
| **Authentication** | `0600` local bearer token file | OS-local `0600` token per device | OIDC JWT discovery, RBAC, agent & per-run tokens |
| **Storage & Sync** | OS-local DuckDB + local `markdown/`/`blobs/` | OneDrive, Google Drive Desktop, Dropbox, Obsidian, or `PeerMirror` API | `fs`, `s3`, `gcs`, `duckvfs` (SharePoint/GDrive), optional DuckLake + Postgres |
| **Embeddings default** | `$0` offline BM25 (`zero`), opt-in hosted | Same per device (or hosted Gemini/OpenAI/OpenRouter) | Hosted Gemini/OpenAI/OpenRouter, `openai-compatible`, or local `embeddinggemma` build |
| **Conflict safety** | `base_sha256` CAS optimistic locking | Never overwritten; surfaced in `/readyz`, `doctor`, `ui`, VS Code | `four-eyes` mirror mode + Loro CRDT + `autonomy: review` drafts & changesets |
| **Metrics & Observability** | Metrics off; pretty logs to stdout | Metrics off; pretty logs + `/w/<name>/readyz` | Dedicated `:9090/metrics`, OTLP traces, JSON logs |
| **PeerMirror (`peer`)** | Allowed | Allowed | **Refused at boot** (must use `four-eyes`) |

## Which Mode Should You Pick?

### Choose Local Solo when…

- You want a fast personal knowledge base for Claude Code, Claude Desktop, or VS Code in minutes.
- You prefer zero Docker, zero external API keys, and `$0` offline BM25 full-text search.
- You want multiple isolated workspaces (`personal`, `work`, `research`) served by one daemon at `/w/<name>/mcp`.

Start with [Local Mode (`ESCUREL_MODE=local`)](/deploy/local-mode/).

### Choose Small Team Multi-Device / Peer when…

- Two to fifteen collaborators already share OneDrive, Google Drive, Dropbox, or an Obsidian vault and do not want to run a server.
- You need headless Linux sync without a desktop sync client using `PeerMirror` (`escurel mirror login onedrive|gdrive`, RFC 8628 device-code OAuth).
- You want derived `.duckdb` files, locks, and tokens strictly excluded from cloud folders, with explicit conflict copies rather than silent overwrites.

See [Workspaces, Multi-Device & Team Sync](/guides/workspaces-and-sync/) and [Local Mode](/deploy/local-mode/).

### Choose Enterprise Server Mode when…

- You need centralized OIDC authentication, group-based RBAC, and pre-retrieval ACL enforcement across users and service accounts.
- Autonomous background agents (`escurel-runner`) should operate under role-scoped tokens and submit `autonomy: review` drafts and changesets for human approval.
- You connect live SQL / Postgres / SAP (ERPL) row backends, Microsoft Teams (`escurel-chat-bridge`), S3/GCS storage, or DuckLake snapshots.

Continue to [Team & Enterprise Server Mode](/deploy/server-mode/) and [SQL, SAP (ERPL), Runner & Teams Bridge](/deploy/integrations/).

## Upgrading Without Rewriting Your Knowledge

Because `markdown/` and `blobs/` are always canonical:

- Moving from **Local Solo → Small Team** adds only a `--sync-dir` or `escurel mirror login` entry in `config.toml`.
- Moving from **Local/Team → Enterprise Server** imports your existing `markdown/` and `blobs/` archive (or sets `ESCUREL_SEED_DIR`), tightens `acl:` rules on skills, enables OIDC, and switches `ESCUREL_MODE=server`.

## Next Steps

- [Local Mode (`ESCUREL_MODE=local`)](/deploy/local-mode/)
- [Team & Enterprise Server Mode](/deploy/server-mode/)
- [VS Code Extension & Terminal UI (TUI)](/deploy/vscode-and-tui/)
- [SQL, SAP (ERPL), Runner & Teams Bridge](/deploy/integrations/)
