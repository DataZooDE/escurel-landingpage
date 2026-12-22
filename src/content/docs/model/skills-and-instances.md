---
title: Skills, Instances & Typed Wikilinks
description: "Define domain schemas with Escurel skills, typed YAML fields, quoted [[wikilinks]], and base_sha256 CAS writes over canonical Markdown."
---

Every page in Escurel is a plain Markdown file with YAML frontmatter. Canonical state lives in `markdown/` (plus uploaded originals in `blobs/`); Escurel builds a derived DuckDB index automatically from those files.

## The Event–Skill–Instance Triad

Escurel organises memory around three linked primitives:

- **Events** record what happened — a captured inbox message (`capture_event`), an uploaded file (`escurel ingest`), or a webhook trigger. Events are immutable records carrying a `label_skill` that names how they are routed and processed.
- **Escurel skills** (`markdown/skills/<id>.md`) are typed contracts. Each skill declares required and optional frontmatter fields, allowed enum values, wikilink target types, access-control rules (`acl:`), and write governance (`autonomy: auto | review | confirm`).
- **Instances** (`markdown/instances/<skill>/<slug>.md`) are the materialised knowledge pages governed by an Escurel skill — notes, projects, decisions, people, ingested documents, or projected external SQL/REST rows.

An instance's current state is the projection of its event sequence, validated by the Escurel skill that defines its schema.

## Skill Definition Schema

An Escurel skill sets `kind: skill` and a stable `id` in YAML frontmatter. The `fields:` list enforces write-time validation across `validate`, `create_draft`, and `update_page`:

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

Supported field kinds and constraints:

| Field Kind | Purpose | Key Options |
|---|---|---|
| `string` | Plain text, titles, tags, URLs | `required`, `non_blank` |
| `int` | Whole number | `required` |
| `float` | Decimal number | `required` |
| `bool` | `true` or `false` | `required` |
| `date` | Calendar date (`YYYY-MM-DD`) | `required` |
| `datetime` | ISO-8601 date or RFC 3339 timestamp | `required` |
| `enum` | Closed set of allowed values | `values: [...]`, `required` |
| `link` | Typed `[[skill::slug]]` wikilink reference | `target_skill: <skill>` or a list (aliases: `to:`, `skill:`), `acyclic: true` |

These eight kinds are the complete set. `target_skill:` is the canonical link option; the bundled packs use its shorter alias `to:`.

## Instance Pages and Quoted Wikilinks

:::caution[Always quote wikilinks in YAML frontmatter]
Write `project: "[[project::atlas-kb]]"`, never `project: [[project::atlas-kb]]`. Unquoted double brackets are valid YAML syntax for a nested array (`[["project::atlas-kb"]]`), which strict YAML parsers and field validators reject. Inside the Markdown body, unquoted `[[skill::slug]]` links parse normally.
:::

Every instance declares `kind: instance`, `skill`, and `id`, plus the fields required by its Escurel skill:

```markdown
---
kind: instance
skill: decision
id: adopt-duckir
at: 2026-10-14T09:30:00Z
title: Adopt DuckDB + DuckIR for hybrid search
status: active
project: "[[project::atlas-kb]]"
decided_by: "[[person::alex-chen]]"
justified_by: "[[document::q4-retrieval-eval]]"
---

Transactional vector and BM25 search inside one embedded index.
See also [[note::benchmark-notes]] for latency measurements.
```

Each frontmatter link becomes a typed row in the derived `links` table whose `src_field` is `frontmatter.<field>` (for example, `frontmatter.justified_by`) and whose `link_skill` is the target skill. Both `neighbours` and the multi-hop provenance queries traverse these typed edges.

## Optimistic Concurrency (`base_sha256` CAS)

To prevent concurrent humans or AI clients from overwriting each other's edits, `update_page` enforces **compare-and-swap (CAS)** optimistic locking via `base_sha256`:

1. Read the page with `expand` (or `escurel page expand`) and inspect its current `content_sha256`.
2. Pass that hash as `base_sha256` when calling `update_page` or `create_draft`.
3. To create a new page that does not yet exist, pass `base_sha256: ""`.
4. If another writer modified the file after your read, the hash check fails and the write is rejected instead of overwriting the newer revision.

On conflict, re-read the page, merge the change intentionally, and retry with the new `content_sha256`.

## Canonical Files vs. Derived Index

Canonical state lives strictly in `markdown/` and `blobs/`; `escurel.duckdb` in OS-local app data is a derived index (metadata, typed `links`, BM25 FTS, and optional `DUCKIR_VSS` vectors) that rebuilds automatically on boot if deleted. Writes commit atomically inside DuckDB before updating canonical Markdown via write-then-rename — see [Solo Local Mode (ESCUREL_MODE=local)](/deploy/local-mode/) for directory layouts and [Embeddings, DuckDB DuckIR & Hybrid Search](/guides/embeddings-and-search/) for indexing and RRF ranking mechanics.

## Next Steps

- Start with the [Personal KB 5-Skill Starter Pack](/model/personal-kb/).
- Explore the 15-skill [Data Science Project Memory & Provenance](/model/project-memory/) pack.
- Review `autonomy: review`, `autonomy: confirm`, and pre-retrieval ACLs in [Draft Reviews, ACLs & Learning Loops](/model/review-and-loops/).
- Inspect tool schemas and profiles in [MCP Tool Profiles & Reference](/reference/mcp-tools/).
