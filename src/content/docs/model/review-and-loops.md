---
title: Draft Reviews, ACLs & Learning Loops
description: "Govern autonomous AI agents with autonomy: review drafts, pre-retrieval ACLs, Loro CRDT co-editing, and human-approved organisational learning loops."
---

Autonomous agents are useful only if people can trust what enters shared memory. Escurel enforces a clear boundary: **agents propose; people approve**. The same Markdown primitives that power a solo laptop KB expand into review queues, pre-retrieval access control, live CRDT co-editing, and organisational double-loop learning.

## The Continuous Self-Improvement Loop

Instead of trapping lessons inside ephemeral chat logs, Escurel ties execution back to durable Markdown contracts in five repeatable stages:

1. **Record** — Capture work events (`capture_event`), uploaded artifacts (`escurel ingest`), execution traces, and decisions linked via typed `[[wikilinks]]`.
2. **Evaluate** — Run bounded provenance checks (`provenance drift`, `provenance abandoned`), `validate` frontmatter contracts, and inspect run tool calls and transcripts.
3. **Propose** — Agents stage updates against sensitive instances or skills as **held drafts** (`create_draft` / `changeset`) rather than mutating truth directly.
4. **Approve** — A human reviews the diff (`escurel draft diff`), checks provenance, and explicitly promotes (`draft promote` / `changeset promote`) or discards the proposal.
5. **Remember why** — Promoted pages carry `base_sha256` history, `supersedes` chains, and links back to the triggering event and evidence, so the next agent and teammate start smarter.

This connects three interlocked loops on one file format:

- **Agent Loop** *(seconds)* — task → lean MCP retrieval (`search → resolve → expand`) → act → emit trace.
- **Personal Loop** *(days)* — save notes, decisions, and fixes locally in plain Markdown with instant DuckDB 2.0.1 recall.
- **Organisational Loop** *(quarters)* — review held proposals against skill contracts and propagate approved improvements to every teammate and agent.

## Held Writes: `autonomy: review`, Drafts & Changesets

Add `autonomy: review` (or `autonomy: confirm`) to any skill page that agents should not overwrite silently — for example `decision`, core policy skills, or external write-back targets:

```yaml
---
kind: skill
id: pricing-policy
autonomy: review
acl:
  read: [public]
  create: [owner, sales]
  update: [owner, sales]
---
```

When an agent or machine token calls `update_page` against an `autonomy: review` skill:

- The gateway does **not** overwrite the base Markdown page.
- It returns `held_for_review` (`review_required`) and stages the proposed edit in the **review queue** as a draft.
- When a single governed agent run proposes multiple coordinated edits, those drafts are grouped into a **changeset** so a human can inspect and promote or discard them together.

### Reviewing Drafts and Changesets via CLI

```sh
# List pending drafts or changesets
escurel draft list --format table
escurel changeset list --format table

# Inspect a unified diff before deciding
escurel draft diff <draft_id>

# Promote or discard a single draft
escurel draft promote <draft_id>
escurel draft discard <draft_id>

# Or promote / discard a whole run's changeset atomically
escurel changeset promote <changeset_id>
escurel changeset discard <changeset_id>
```

> **Skill edits & human promotion:** In server mode, modifying a `kind: skill` page (or promoting a draft of one) requires `escurel:admin` or membership in `ESCUREL_SKILL_ADMIN_GROUPS`. Write-back drafts targeting external SQL/REST/MCP backends always require a non-agent promoter (`promote_requires_human`).

For isolated multi-page experiments before merging back into the main timeline, Escurel also provides **branches**: `escurel branch create|list|merge|abandon`.

## Pre-Retrieval ACLs (Fail-Closed)

Access control is enforced **before** a single candidate reaches your prompt — never as an afterthought prompt instruction:

- **Read ACLs fail closed:** Predicate filtering runs inside DuckDB before BM25 and vector hits are ranked. Unreadable instances never appear in `search`, `list_instances`, `neighbours`, or `provenance_report`. Multi-hop `provenance_ancestry` paths through unreadable nodes return `reachable: false` with zero existence leak.
- **Symmetric write ACLs:** Controlled by `ESCUREL_WRITE_ACL` (default `enforce`; also supports `log` or explicit opt-out `off`). Only owner or admin (or listed groups) may mutate restricted instances; public/no-owner instances are admin-write-only under enforcement.
- **Role-scoped tool narrowing:** `ESCUREL_AUTH_ROLE_TOOLS` limits service roles to an explicit allow-list of agent-scope tools (`role=tool,tool;role=tool`), and `ESCUREL_AUTH_ROLE_REQUIRES_RUN` can require signed run tokens for `create_draft`.
- **Event ACLs:** Optional per-event visibility via `ESCUREL_EVENT_ACL=off|log|enforce`.

## Live Co-Editing with Loro CRDT Sessions

When multiple people and agents edit the same page simultaneously (for example in VS Code or the Web Workbench), Escurel uses server-hosted **Loro CRDT** sessions persisted in DuckDB's `crdt_ops` / `crdt_snapshots` tables:

- Open a session with `open_session` (`escurel session open <page_id>` or `--draft <draft_id>`).
- Stream incremental operations via WebSocket (`/ws`) or HTTP (`apply_op` / `escurel session apply`).
- Close with commit (`close_session` / `escurel session close`), which writes the merged canonical Markdown back through the standard validation pipeline.

Every session supports op-author attribution (`escurel page op-authors`) and snapshot history (`escurel page snapshots`).

## Next Steps

- See how local and enterprise enforcement differ in [Deployment Modes: Local vs Team Server](/deploy/).
- Review held drafts visually in the [VS Code Extension & Terminal UI](/deploy/vscode-and-tui/).
- Explore `ESCUREL_WRITE_ACL`, `ESCUREL_SKILL_ADMIN_GROUPS`, and `ESCUREL_AUTH_ROLE_TOOLS` in [Environment Variables & config.toml](/reference/env/).
