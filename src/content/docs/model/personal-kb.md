---
title: Personal KB 5-Skill Starter Pack
description: "Start fast with the 5-skill personal-kb pack (note, project, decision, person, document) designed for personal second brains and small team KBs."
---

The `personal-kb` starter pack is the default ontology installed by `escurel init --pack personal-kb`. It gives you five tightly focused skills covering notes, projects, decisions, people, and ingested documents — minimal enough for an LLM to learn in one `list_skills` call, yet structured enough to power typed wikilinks and provenance queries.

## Quick Start

Initialize a local workspace with `personal-kb`, start the daemon, and connect your AI assistant:

```sh
escurel init --pack personal-kb
escurel up
escurel connect claude-code     # or: claude-desktop / vscode
```

By default, every client uses the `< 8 KB` 10-tool `personal` MCP profile so schema definitions leave your prompt budget free for real content.

## The Five Starter Skills

| Skill | Required Frontmatter | Optional Frontmatter | Backend / Notes |
|---|---|---|---|
| `note` | `title` | `at`, `tags`, `project`, `about`, `related`, `source`, `author` | Freeform notes, meeting takeaways, reference snippets |
| `project` | `title`, `status` (`active` \| `paused` \| `completed` \| `archived`) | `at`, `owner`, `part_of` (acyclic), `tags`, `summary` | Groups notes, decisions, people, and documents; nests via `part_of` |
| `decision` | `at`, `title`, `status` (`active` \| `superseded` \| `reversed`) | `decided_by`, `project`, `motivated_by`, `justified_by`, `supersedes` (acyclic), `abandons`, `tags` | Records *what* was decided and *why* with evidence links |
| `person` | `name` | `role`, `org`, `email`, `tags`, `notes` | Human contacts referenced by projects, decisions, and notes |
| `document` | *(none required)* | `title`, `source`, `project`, `about`, `author`, `tags` | `backend.kind: document` — PDF, DOCX, PPTX, XLSX, MD, TXT extracted and chunked (`max_chars: 800`, `overlap: 80`) |

All five starter skills ship with permissive `acl: { read: [public], create: [public], ... }` defaults for frictionless solo use.

## Example Instance Pages

### A `project` page

```markdown
---
kind: instance
skill: project
id: atlas-kb
title: Atlas Knowledge Base
status: active
at: 2026-10-01T09:00:00Z
owner: "[[person::alex-chen]]"
tags: "search, internal"
summary: Unify product specs, customer notes, and architecture decisions.
---

Primary workspace for Q4 documentation consolidation and retrieval evaluation.
```

### A `decision` page with quoted provenance links

```markdown
---
kind: instance
skill: decision
id: adopt-duckir
at: 2026-10-14T09:30:00Z
title: Adopt DuckDB 2.0.1 + DuckIR for hybrid search
status: active
decided_by: "[[person::alex-chen]]"
project: "[[project::atlas-kb]]"
motivated_by: "[[project::atlas-kb]]"
justified_by: "[[document::q4-retrieval-eval]]"
abandons: "Separate external vector DB service"
---

Use transactional DuckIR vector search fused with BM25 full-text search so
solo laptops and team servers share a single storage engine.
```

### A `note` page linking back to people and decisions

```markdown
---
kind: instance
skill: note
id: q4-kickoff-notes
title: Q4 Kickoff Notes
at: 2026-10-02T14:00:00Z
project: "[[project::atlas-kb]]"
about: "[[person::alex-chen]]"
related: "[[decision::adopt-duckir]]"
tags: "meeting, kickoff"
---

- Confirmed PDF and DOCX folders will be ingested with `escurel ingest --recursive`.
- Keeping `$0` offline BM25 as the default for new laptops.
```

## Ingesting Documents into `document`

The `document` skill is backed by `backend.kind: document` and accepts `application/pdf`, DOCX, PPTX, XLSX, `text/markdown`, and `text/plain`. Originals stay untouched in `blobs/` while extracted text is chunked into searchable passages:

```sh
escurel ingest ./notes/ ./reports/quartalsbericht.pdf --recursive
```

Document instances are read-only projections of their uploaded bytes. To add commentary or conclusions, create a `note` or `decision` that links to `[[document::<id>]]` rather than editing the extracted chunk page directly.

## Moving from Solo to a Small Team

When a solo KB grows to 2–15 teammates, you keep the exact same `markdown/` files and upgrade incrementally:

1. **Sync cleanly across devices:** Pass `--sync-dir ~/OneDrive/Escurel` during `init` (or `workspace add team --pack personal-kb --sync-dir ...`), or configure ownerless cloud sync via `escurel mirror login onedrive|gdrive`. See [Workspaces, Multi-Device & Team Sync](/guides/workspaces-and-sync/).
2. **Tighten skill ACLs:** Replace `read: [public]` / `update: [public]` with explicit owners and groups (for example, `read: [owner, engineering]`) once you deploy with OIDC authentication in [Server Mode](/deploy/server-mode/).
3. **Add `autonomy: review`:** Protect high-signal skills like `decision` and `project` so autonomous agents stage changes as drafts rather than mutating truth directly. Clients that need to call `create_draft` or `validate` should use `--profile knowledge` or `--profile agent` (the `< 8 KB` `personal` profile intentionally omits them).
4. **CI or server seeding:** Seed a server tenant directly with `ESCUREL_SEED_DIR=examples/personal-kb` paired with `ESCUREL_MCP_TOOL_PROFILE=personal` (or per-request `POST /mcp?profile=personal`).

## Next Steps

- Learn the full contract rules in [Skills, Instances & Typed Wikilinks](/model/skills-and-instances/).
- Review how drafts and ACLs work in [Draft Reviews, ACLs & Learning Loops](/model/review-and-loops/).
- Add structured research tracking with [Data Science Project Memory & Provenance](/model/project-memory/).
