---
title: What Is Escurel?
description: Discover how Escurel turns plain Markdown and DuckDB DuckIR into an agentic knowledge management system scaling from solo laptop to team loops.
---

**Escurel** (*Old French for squirrel*) is a persistent, typed, token-efficient Markdown knowledge base and **MCP memory server** for AI agents. It keeps your notes, decisions, projects, and uploaded documents as plain files you own — and scales without rewrite from a solo laptop to governed **organisational learning loops**.

If you want to try it right away, jump to the [3-minute quickstart](/start/quickstart/).

## Start practical: one folder, one binary

Most AI assistants lose context the moment a session ends. Escurel solves that with the simplest possible foundation:

- **Canonical plain files:** Every type definition (*skill*) and memory (*instance*) lives as a readable `.md` file with YAML frontmatter and typed `[[skill::slug]]` wikilinks. Binary originals (PDF, DOCX, PPTX, XLSX) stay untouched under `blobs/`.
- **Local DuckDB 2.0.1 index:** Escurel indexes your files in a derived `escurel.duckdb` database combining **BM25 full-text search** with optional **DuckIR (`DUCKIR_VSS`)** vector embeddings via Reciprocal Rank Fusion (RRF). Delete the database and it rebuilds automatically from `markdown/` and `blobs/`.
- **Lean `< 8 KB` MCP memory:** Instead of stuffing 60+ tool schemas or entire folders into every prompt, Escurel defaults to the **10-tool `personal` MCP profile** (`< 8 KB` schema payload). Agents run `search → resolve → expand` to pull only the exact blocks they need.
- **Zero Docker, zero API key required to start:** Offline BM25 full-text search (`--provider zero`) works immediately at `$0` with zero network egress.

## Scale smoothly through three learning loops

The same Markdown contract and binary power three progressively broader feedback loops:

| Loop | Timescale | What happens | Typical runtime |
|---|---|---|---|
| **01 · Agent Loop** | Seconds | An AI agent searches typed skills and memories via `< 8 KB` MCP, executes a task, and leaves verifiable traces or drafts. | Claude Code, Claude Desktop, Codex, `escurel-runner` |
| **02 · Personal Loop** | Days | You capture notes, decisions, and corrections directly in local Markdown or synced cloud folders (`--sync-dir` / `PeerMirror`). Search improves every session. | Local daemon (`ESCUREL_MODE=local`), VS Code, `escurel ui` |
| **03 · Organisational Loop** | Quarters | Teams review held `autonomy: review` drafts, enforce pre-retrieval OIDC ACLs, and promote approved skill updates so every teammate and agent learns from collective experience. | Team Server (`ESCUREL_MODE=server`), Loro CRDT, approval queues |

Nothing gets discarded when you grow. A note authored on your laptop in `personal-kb` uses the exact same `kind: instance` frontmatter, `[[wikilink]]` syntax, and validation rules as a governed enterprise knowledge base.

## What lives in a workspace

Escurel keeps a strict boundary between portable knowledge and machine-local runtime state:

| Layer | Location | Contents | Synced or backed up? |
|---|---|---|---|
| **Canonical knowledge** | `markdown/skills/`, `markdown/instances/`, `blobs/` | Plain `.md` files with YAML frontmatter + original PDF/Office files | **Yes** — safe for Git, OneDrive, Google Drive, and `escurel backup` |
| **Derived index & secrets** | OS-local app data dir | `escurel.duckdb`, `server.lock`, `0600` bearer token, OAuth tokens | **No** — never synced, never included in backup archives |

This split lets you keep a synced folder completely clean of hidden clutter while guaranteeing two devices can never corrupt each other's DuckDB file.

## Starter packs you can use immediately

- **[`personal-kb`](/model/personal-kb/)** — 5 skills (`note`, `project`, `decision`, `person`, `document`) for solo second brains, engineering notebooks, and small-team KBs (2–15 people).
- **[`project-memory`](/model/project-memory/)** — 15 skills connecting a *knowledge graph* (datasets, analyses, results, hypotheses, decisions) with an *expectation graph* (stakeholders, goals, constraints, criteria) plus read-only provenance tools over stock DuckDB.

## Next steps

- Understand why typed files and feedback loops outperform chat memory: [Why learning loops beat chat memory](/start/why-loops/)
- Install Escurel on macOS, Windows, Linux, or Docker: [Install Escurel](/start/install/)
- Launch your first local workspace in three minutes: [3-minute quickstart](/start/quickstart/)
- Wire up Claude Code with 6 skills and 6 slash commands: [Claude Code plugin](/guides/claude-code-plugin/)
