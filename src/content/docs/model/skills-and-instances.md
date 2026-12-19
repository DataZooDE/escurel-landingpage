---
title: Skills, Instances & Typed Wikilinks
description: "Model your domain with Markdown skills, typed YAML fields, quoted [[wikilinks]], and base_sha256 CAS edits for safe agentic knowledge management."
---

Every concept in Escurel is a plain Markdown file with YAML frontmatter. Rather than locking institutional knowledge inside a proprietary vector database, Escurel treats your `markdown/` folder (plus uploaded originals in `blobs/`) as the sole source of truth and builds a derived **DuckDB 2.0.1** index automatically.

## The Event–Skill–Instance Triad

Escurel organises memory around three linked primitives:

- **Events** capture what happened — a meeting note, a captured inbox message (`capture_event`), an uploaded report (`escurel ingest`), or a scheduled webhook trigger. Events are immutable records that name a `label_skill` to describe how they should be processed.
- **Skills** (`markdown/skills/<id>.md`) are **typed contracts**. A skill declares required and optional frontmatter fields, allowed enum values, wikilink target types, access-control rules (`acl:`), and whether autonomous writes should be held for human approval (`autonomy: review`).
- **Instances** (`markdown/instances/<skill>/<slug>.md`) are the materialised knowledge pages governed by a skill — your notes, projects, decisions, people, documents, or external SQL/REST rows.

An instance's current state is the projection of its event sequence, mediated by the skills that describe how each event updates durable memory.

## Skill Definition Schema

A skill page sets `kind: skill` and a stable `id` in YAML frontmatter. The `fields:` list enforces write-time validation across both `validate` and `update_page`:

```yaml
---
kind: skill
id: decision
summary: Recorded decision with status, rationale, and provenance links.
description: A recorded choice with rationale, alternatives considered, and links to supporting notes, projects, or people.
acl:
  read: [public]
  create: [public]
  update: [public]
  delete: [public]
required_frontmatter: [at, title, status]
optional_frontmatter: [decided_by, project, motivated_by, justified_by, supersedes, abandons, tags]
fields:
  - { name: at, kind: datetime, required: true }
  - { name: title, kind: string, required: true, non_blank: true }
  - { name: status, kind: enum, values: [active, superseded, reversed], required: true }
  - { name: decided_by, kind: link, to: person }
  - { name: project, kind: link, to: project }
  - { name: motivated_by, kind: link, to: [note, project] }
  - { name: justified_by, kind: link, to: [document, note] }
  - { name: supersedes, kind: link, to: decision, acyclic: true }
  - { name: abandons, kind: string }
  - { name: tags, kind: string }
---
```

Supported field constraints include:

| Field Kind | Purpose | Key Options |
|---|---|---|
| `string` | Plain text, titles, tags, URLs | `required`, `non_blank` |
| `datetime` | ISO-8601 date or RFC 3339 timestamp | `required` |
| `enum` | Closed set of valid values | `values: [...]`, `required` |
| `link` | Typed `[[skill::slug]]` wikilink reference | `to: <skill>` or `to: [...]`, `acyclic: true` |

## Instance Pages and Quoted Wikilinks

Every instance sets `kind: instance`, `skill`, and `id`, plus the fields required by its skill contract:

```markdown
---
kind: instance
skill: decision
id: adopt-duckir
at: 2026-10-14T09:30:00Z
title: Adopt DuckDB 2.0.1 + DuckIR for hybrid search
status: active
project: "[[project::atlas-kb]]"
decided_by: "[[person::alex-chen]]"
justified_by: "[[document::q4-retrieval-eval]]"
---

Transactional vector + BM25 search with zero daemon lock-in.
See also [[note::benchmark-notes]] for latency measurements.
```

> **Always quote wikilinks in YAML frontmatter.** Write `project: "[[project::atlas-kb]]"` rather than `project: [[project::atlas-kb]]`. Unquoted double brackets are valid YAML syntax for nested arrays (`[["project::atlas-kb"]]`), which causes strict YAML parsers and field validators to reject the link. Inside the Markdown body, unquoted `[[skill::slug]]` links work normally.

Each frontmatter link becomes a typed row in the derived `links` table whose `src_field` is `frontmatter.<field>` (for example, `frontmatter.justified_by`) and whose `link_skill` is the target skill. Both `neighbours` and the multi-hop provenance tools traverse these typed edges.

## Optimistic Concurrency (`base_sha256` CAS)

To prevent concurrent humans or AI agents from silently overwriting each other's edits, `update_page` uses **compare-and-swap (CAS)** optimistic locking via `base_sha256`:

1. Read the page with `expand` (or `escurel page expand`) and inspect its current `sha256`.
2. Pass that hash as `base_sha256` when calling `update_page`.
3. To create a brand-new page, pass `base_sha256: ""` (empty string).
4. If another writer modified the file in the meantime, the hash check fails and the write is rejected instead of clobbering changes.

Re-read the updated page, merge your change intentionally, and retry with the new `base_sha256`.

## Canonical Markdown vs Derived DuckDB 2.0.1

Escurel separates human-owned canonical state from its disposable query index:

| Layer | Location | Synced / Backed Up? | Role |
|---|---|---|---|
| **Canonical files** | `markdown/` + `blobs/` | Yes (Git, OneDrive, Google Drive, `escurel backup`) | Plain Markdown skills, instances, and original PDF/Office bytes |
| **Derived index** | `escurel.duckdb` (OS-local app data) | Never | Relational metadata, typed `links`, BM25 FTS, `DUCKIR_VSS` vectors, and `resolved_links` view |

The DuckDB transaction is the atomicity primitive for writes: pages, links, blocks, and CRDT ops commit together before canonical Markdown is updated via write-then-rename. If `escurel.duckdb` is ever deleted or corrupted, Escurel rebuilds it automatically from `markdown/` and `blobs/` on the next boot.

## Next Steps

- Start immediately with the [Personal KB 5-skill starter pack](/model/personal-kb/).
- Explore the 15-skill [Data Science Project Memory & Provenance](/model/project-memory/) vertical.
- Learn how `autonomy: review` and pre-retrieval ACLs work in [Draft Reviews, ACLs & Learning Loops](/model/review-and-loops/).
- Inspect every MCP tool parameter in the [MCP Tool Profiles & Reference](/reference/mcp-tools/).
