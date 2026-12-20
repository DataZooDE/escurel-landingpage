---
title: What Is Escurel?
description: "Escurel connects AI harnesses to owned plain-Markdown memory across Agent, Personal, and Organisational loops—from Solo laptops to multi-team scale."
---

**Escurel** (*Old French for squirrel*) is a persistent, typed, token-efficient Markdown knowledge base and **MCP memory server** for AI agents. **Buy the AI; own the knowledge.** Your skills, notes, decisions, projects, and uploaded documents stay as plain files you own — scaling without rewrite from a **Solo** laptop to **Team & Department** workspaces and governed **Organisation** learning loops.

Want to try it right away? Jump to the [3-minute Solo quickstart](/start/quickstart/) or [install Escurel](/start/install/).

## Start practical: one clean folder, every AI tool

Most AI assistants lose context the moment a session ends, or trap your memory inside one vendor's cloud. Escurel gives every AI harness you use one shared, plain-file memory:

- **Canonical plain files in `~/Escurel/<workspace>/`:** Every type definition (*skill*) and memory (*instance*) lives as a readable `.md` file with YAML frontmatter and typed `[[skill::slug]]` wikilinks. Binary originals (PDF, DOCX, PPTX, XLSX) stay untouched under `blobs/`. Zero hidden files pollute your workspace folder.
- **Disposable local DuckDB 2.0.1 index:** Escurel indexes your files in a derived `escurel.duckdb` database inside OS app data, combining **BM25 full-text search** with optional **DuckIR (`DUCKIR_VSS`)** vector embeddings via Reciprocal Rank Fusion (RRF). Delete the index and it rebuilds cleanly from `markdown/` and `blobs/`.
- **Lean `< 8 KB` MCP memory:** Instead of stuffing 60+ tool schemas or whole folders into every prompt, Escurel defaults to the **10-tool `personal` MCP profile** (`< 8 KB` schema payload). Agents run `search → resolve → expand` to pull only the exact blocks they need.
- **Zero Docker, zero API key required to start:** Offline BM25 full-text search (`--provider zero`) works immediately at `$0` with zero network egress.

## Three interlocked learning loops

Escurel separates the **AI harnesses you buy** from the **owned memory, inbox, and skills** that compound over time. Three loops run at different speeds and feed each other in both directions:

| Zone | Loop | Timescale | Learning type | What happens | Signal flow |
|---|---|---|---|---|---|
| **YOU BUY · AI HARNESSES** | **01 · Agent loop** | `seconds` | **Single-loop** *(rules stay fixed)* | Claude, ChatGPT, Codex, and Copilot fix the immediate task using your current skills and linked instances. | Sends **traces** up into Escurel; pulls **skills** back down. |
| **ESCUREL · OWNED MEMORY, INBOX & SKILLS** | **02 · Personal loop** | `minutes to days` | **Single-loop** *(rules stay fixed)* | Inside Escurel, you fix one person's workflow — capturing corrections, refining personal skills, and updating linked instances across your devices. | Sends **traces & corrections** upward; receives **approved skills & rules** back down. |
| **ESCUREL · OWNED MEMORY, INBOX & SKILLS** | **03 · Organisational loop** | `weeks` | **Double-loop** *(rules can change · Slow loop holds the memory)* | Escurel evaluates team traces against KPIs and drives inbox cascades; owners review diffs and approve changes to shared skills, rules, and processes. | Propagates **approved skills & rules** back down to every person and every AI harness. |

### Why single-loop vs double-loop matters — and why the slow loop holds the memory

- **Single-loop learning (Agent + Personal loops)** keeps the shared rules fixed: it fixes a single output inside an AI harness (`seconds`) or smooths out one person's workflow inside Escurel (`minutes to days`).
- **Double-loop learning (Organisational loop)** changes the shared skills, rules, and processes themselves (`weeks`). When team traces and corrections expose a recurring failure or KPI gap, owners approve an upgrade once and push it back down to every person and every AI tool.
- **The slow loop holds the memory:** Models and AI harnesses turn over every few months, and chat transcripts fade immediately. Storing durable, human-approved rules in the slow Organisational loop — as plain Markdown with full provenance — ensures institutional knowledge survives vendor switches and compounds across teams.

Read the full deep dive in [Why learning loops beat chat memory](/start/why-loops/).

## One unbroken architecture across three tiers

Nothing gets discarded or migrated as adoption expands. The exact same `markdown/` skills, linked instances, and `[[wikilinks]]` power every tier:

| Tier | Scope | How it runs | Start here |
|---|---|---|---|
| **01 · Solo** | `1 person` | Local, zero-friction: 1-click inside Claude Desktop (`escurel.mcpb`), Claude Code, or Codex — or via the Escurel Desktop Tray app & CLI with clean `~/Escurel` folders. | [Install Escurel](/start/install/) · [Solo Local Mode](/deploy/local-mode/) |
| **02 · Team & Department** | `2–25 people` | **Hosted Escurel Cloud (Recommended):** Managed shared workspaces, owner-approval diff queues, zero sync-conflict ops, SSO/OIDC, EU/Frankfurt hosting, zero lock-in. | [Hosted Escurel Cloud](/deploy/hosted-team/) |
| **03 · Organisation** | `Multi-team` | **Self-Hosted Custom:** Multi-team gateway with OIDC RBAC, event inbox cascades, S3/GCS/DuckLake storage, and live SQL, SAP, and API connectors. | [Organisation Server Mode](/deploy/server-mode/) · [Integrations](/deploy/integrations/) |

## Clean folder split: visible knowledge vs OS runtime state

Escurel draws a strict boundary between portable knowledge and machine-local runtime state:

| Layer | Location | Contents | Synced or backed up? |
|---|---|---|---|
| **Canonical knowledge** | `~/Escurel/<workspace>/` (`markdown/skills/`, `markdown/instances/`, `blobs/`) | Plain `.md` files with YAML frontmatter + original PDF/Office files (zero hidden clutter) | **Yes** — safe for OneDrive, Google Drive, Dropbox, Obsidian, Git, and `escurel backup` |
| **Derived index, secrets & binaries** | OS-local app data dir | `config.toml`, `0600` bearer token, `server.lock`, `escurel.duckdb`, OAuth tokens, cached binaries | **No** — never synced, never included in backup archives |

This split keeps synced folders completely free of hidden files while guaranteeing two devices can never corrupt each other's DuckDB index.

## Starter packs you can use immediately

- **[`personal-kb`](/model/personal-kb/)** — 5 skills (`note`, `project`, `decision`, `person`, `document`) for solo second brains, engineering notebooks, and team KBs.
- **[`project-memory`](/model/project-memory/)** — 15 skills connecting a *knowledge graph* (datasets, analyses, results, hypotheses, decisions) with an *expectation graph* (stakeholders, goals, constraints, criteria) plus read-only provenance tools over stock DuckDB.

## Next steps

- Understand the three interlocked loops and why the slow loop holds the memory: [Why learning loops beat chat memory](/start/why-loops/)
- Install inside your AI app or via the Desktop Tray app & CLI: [Install Escurel](/start/install/)
- Launch your first Solo workspace in three minutes: [3-minute Solo quickstart](/start/quickstart/)
- Compare Solo, Hosted Team & Department, and Self-Hosted Organisation tiers: [Deployment tiers](/deploy/)
