---
title: Personal KB 5-Skill Starter Pack
description: "Schema reference for the 5-skill personal-kb pack (note, project, decision, person, document), with concrete instance examples and CLI usage."
---

The `personal-kb` starter pack is the default ontology installed by `escurel init --pack personal-kb`. It defines five Escurel skills — `note`, `project`, `decision`, `person`, and `document` — small enough for an AI client to inspect in a single `list_skills` call while supporting typed wikilinks and provenance traversal.

## Initialize and Create Your First Page

Initialize a local workspace with `personal-kb`, start the daemon, and connect an AI client:

```sh
escurel init --pack personal-kb
escurel up
escurel connect claude-code     # or: claude-desktop / vscode
```

By default, connected AI clients use the `< 8 KB` 10-tool `personal` MCP profile so tool definitions leave prompt capacity for retrieved context.

To verify the pack end to end from the CLI, write a `project` instance, search for it, and expand the stored record:

```sh
# 1. Create a project instance (reads Markdown from stdin)
escurel page update markdown/instances/project/atlas-kb.md <<'EOF'
---
kind: instance
skill: project
id: atlas-kb
title: Atlas Knowledge Base
status: active
at: 2026-10-01T09:00:00Z
tags: "search, internal"
summary: Unify product specs, customer notes, and architecture decisions.
---

Primary workspace for Q4 documentation consolidation and retrieval evaluation.
EOF

# 2. Search indexed project instances
escurel search "Atlas Knowledge Base" --skill project --format table

# 3. Inspect frontmatter, body, outbound links, and content_sha256
escurel page expand markdown/instances/project/atlas-kb.md
```

## The Five Starter Skills

| Escurel Skill | Required Frontmatter | Optional Frontmatter | Backend / Notes |
|---|---|---|---|
| `note` | `title` | `at`, `tags`, `project`, `about`, `related`, `source`, `author` | Freeform notes, meeting records, reference snippets |
| `project` | `title`, `status` (`active` \| `paused` \| `completed` \| `archived`) | `at`, `owner`, `part_of` (acyclic), `tags`, `summary` | Groups notes, decisions, people, and documents; nests via `part_of` |
| `decision` | `at`, `title`, `status` (`active` \| `superseded` \| `reversed`) | `decided_by`, `project`, `motivated_by`, `justified_by`, `supersedes` (acyclic), `abandons`, `tags` | Records what was decided and why, with evidence links |
| `person` | `name` | `role`, `org`, `email`, `tags`, `notes` | People referenced by projects, decisions, and notes |
| `document` | *(none required)* | `title`, `source`, `project`, `about`, `author`, `tags` | `backend.kind: document` — extracts and chunks PDF, DOCX, PPTX, XLSX, MD, TXT (`max_chars: 800`, `overlap: 80`) |

Four of the five starter skills (`note`, `project`, `decision`, `person`) ship with `acl: { read: [public], create: [public], update: [public], delete: [public] }` for direct Solo use. `document` declares only `read: [public]` and `create: [public]`, because uploaded document overlays are read-only.

The pack is embedded in the `escurel` binary and materializes on `escurel init` or first start. Each starter skill carries a Title Case `title:` (`Note`, `Project`, `Decision`, `Person`, `Document`) that Escurel Desktop, VS Code, and the MCP Apps show in place of the bare id.

## Example Instance Pages

### A `decision` page with quoted provenance links

```markdown
---
kind: instance
skill: decision
id: adopt-duckir
at: 2026-10-14T09:30:00Z
title: Adopt DuckDB + DuckIR for hybrid search
status: active
decided_by: "[[person::alex-chen]]"
project: "[[project::atlas-kb]]"
motivated_by: "[[project::atlas-kb]]"
justified_by: "[[document::q4-retrieval-eval]]"
abandons: "Separate external vector DB service"
---

Use transactional DuckIR vector search fused with BM25 full-text search so
Solo workspaces and server deployments share one storage engine.
```

### A `note` page linking to people and decisions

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
- Keeping `$0` offline BM25 (`provider = zero`) as the default for local workspaces.
```

## Ingesting Documents into `document`

The `document` skill uses `backend.kind: document` and accepts PDF, DOCX, PPTX, XLSX, Markdown, and plain text. Originals remain untouched in `blobs/` while extracted text is chunked into searchable passages:

```sh
escurel ingest ./notes/ ./reports/quartalsbericht.pdf --recursive
```

Document instances are read-only projections of their uploaded bytes. To record commentary or conclusions, create a `note` or `decision` that links to `[[document::<id>]]` rather than editing the extracted chunk page directly.

## Growing beyond Solo

The `personal-kb` Markdown schema does not change as usage grows; only the hosting and governance layer changes across tiers:

- **Solo across multiple devices:** Keep the same `markdown/` and `blobs/` tree in sync across your own machines using `--sync-dir` or `PeerMirror`. See [Workspaces & Solo Multi-Device Sync](/guides/workspaces-and-sync/).
- **Team & Department (2–25 people):** Move the workspace into managed hosting for shared workspaces, SSO/OIDC authentication, and owner-reviewed draft queues without coordinating file sync across teammates. See [Team & Department — Hosted Escurel Cloud](/deploy/hosted-team/).
- **Organisation (self-hosted multi-team):** Deploy `ESCUREL_MODE=server` with OIDC RBAC, tightened skill `acl:` rules (for example `read: [owner, engineering]`), and `autonomy: review` on high-impact skills such as `decision` and `project`. Seed a server tenant directly with `ESCUREL_SEED_DIR=examples/personal-kb` and `ESCUREL_MCP_TOOL_PROFILE=personal` (use `--profile knowledge` for `validate` and the draft review tools, or `--profile agent` for explicit `create_draft` calls). See [Organisation — Self-Hosted Server Mode](/deploy/server-mode/).

## Reviewing Writes in Solo

You do not need a larger profile to get review. In Solo local mode, `update_page` in the 10-tool `personal` profile already holds a write as an open draft when the target skill declares `autonomy: review` or `confirm`, and `list_skills` reports `open_draft_count` for that skill while drafts are open. The starter skills default to `auto`; add `autonomy: review` to `decision` if you want to approve each recorded decision. See [Draft Reviews, ACLs & Learning Loops](/model/review-and-loops/).

## Next Steps

- Review frontmatter validation and `base_sha256` CAS rules in [Skills, Instances & Typed Wikilinks](/model/skills-and-instances/).
- Configure held drafts and pre-retrieval ACLs in [Draft Reviews, ACLs & Learning Loops](/model/review-and-loops/).
- Add structured analytics provenance with [Data Science Project Memory & Provenance](/model/project-memory/).
