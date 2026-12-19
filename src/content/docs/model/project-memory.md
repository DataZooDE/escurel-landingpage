---
title: Data Science Project Memory & Provenance
description: "Track datasets, hypotheses, decisions, and stakeholder goals with the 15-skill project-memory pack and detect expectation drift directly over DuckDB."
---

The optional **`project-memory`** starter pack (`examples/project-memory/`, ratified by ADR-0010) turns an Escurel workspace or tenant into a persistent, hypothesis-centric, expectation-aware memory for long-running data-science and analytics projects.

A tenant that never subscribes remains a standard Escurel KB. Subscribing adds 15 read-only base skills while your team authors instances in its own overlay — zero changes to the underlying storage format or closed `skill` / `instance` page model.

## Why Two Graphs?

Long-running analytics projects hold two evolving networks, and most lost context originates in the second:

- **Knowledge graph** — how understanding is built: `dataset → analysis → result → hypothesis`.
- **Expectation graph** — what stakeholders want and how it shifts: `stakeholder → goal → expectation / constraint → success_criterion`, ranked by `priority`.

**`decision` is the bridge**: `motivated_by` points into the expectation graph (*why we wanted this*), while `justified_by` points into the knowledge graph (*what the data showed*). When a stakeholder reframes an expectation (`supersedes`), earlier decisions resting on the old expectation become detectable immediately.

## The 15 Skills in `project-memory`

Thirteen first-class entity skills plus two documentation/assistant skills:

| Skill | Graph / Layer | Event-typed | Purpose |
|---|---|---|---|
| `stakeholder` | Expectation | No | Person or role whose goals shape the project |
| `goal` | Expectation | Yes | Desired outcome held by a stakeholder |
| `expectation` | Expectation | Yes | Concrete, revisable statement of what is expected |
| `constraint` | Expectation | Yes | Limit the project must respect |
| `priority` | Expectation | No | Named ranking level for goals |
| `success_criterion` | Expectation | No | Measurable bar deciding whether a goal is met |
| `hypothesis` | Knowledge / Bridge | Yes | Falsifiable claim linking expectations to data |
| `dataset` | Knowledge | No | Data source consumed by an analysis |
| `analysis` | Knowledge | Yes | Unit of analytical work over datasets |
| `result` | Knowledge | Yes | Measured finding produced by an analysis |
| `decision` | **Bridge** | Yes | Committed choice — the primary "why" record |
| `project` | Structure | No | Bounded effort with lifecycle; nests via `part_of` |
| `conclusion` | Structure | Yes | Durable takeaway a closed project hands off via `builds_on` |
| `project-memory` | Documentation | No | Overview skill describing the two-graph model and relation vocabulary |
| `project-memory-assistant` | Playbook | No | Conversational playbook turning any MCP chat client into a guided assistant |

## Relation Vocabulary (Typed Provenance Edges)

Provenance points backward in time so pages name their causes at write time without editing historical records. Each frontmatter field becomes a typed edge in DuckDB's `resolved_links` view:

- **Expectation graph:** `held_by`, `refines`, `prioritized_by`, `measured_by`, `constrains`, `supersedes`
- **Knowledge graph:** `uses`, `derived_from`, `produced_by`, `supports`, `refutes`, `prev_result`
- **Bridge:** `tests` (`hypothesis → expectation`), `motivated_by`, `justified_by`, `addresses`, `abandons`, `decided_by`
- **Structure & lifecycle:** `part_of`, `scope`, `concluded_by`, `concludes`, `supported_by`, `decided`, `synthesizes`, `builds_on`

## Worked Example: Detecting Expectation Drift

In the bundled churn-project fixture, the team builds a GBM (AUC 0.82) under `expectation::churn-v1` ("one model for the whole customer base") and decides to ship it. Later, stakeholders reframe the target to high-value customers only (`expectation::churn-v2`):

```markdown
---
kind: instance
skill: expectation
id: churn-v2
at: 2026-03-02T10:00:00Z
statement: Only churn among high-value (top-decile revenue) customers matters.
refines: "[[goal::reduce-churn]]"
supersedes: "[[expectation::churn-v1]]"
status: current
confidence: high
---

# Expectation v2 — high-value churn only

Reframes the target and orphans [[decision::ship-full-base-model]].
```

```markdown
---
kind: instance
skill: decision
id: ship-full-base-model
at: 2026-02-06T09:00:00Z
title: Ship the full-base GBM to production
decided_by: "[[stakeholder::marketing-lead]]"
motivated_by: "[[expectation::churn-v1]]"
justified_by: "[[result::gbm-auc]]"
addresses: "[[hypothesis::gradient-boost]]"
status: orphaned
---

Rests on [[expectation::churn-v1]], which was superseded by [[expectation::churn-v2]].
```

*(Wikilinks above are quoted for strict YAML safety. Always quote `"[[skill::slug]]"` in your own frontmatter.)*

## Four Bounded Read-Only Provenance Queries

Under ADR-0010, Escurel computes multi-hop graph queries over the derived `resolved_links` view using **stock DuckDB recursive CTEs** — zero external graph database and zero raw SQL supplied by agents. All traversals are depth-bounded, cycle-guarded, and **ACL-filtered fail-closed** (a multi-hop path through an unreadable node reports `reachable: false` so private pages never leak).

| Logical Query (ADR-0010) | CLI Command | MCP Tool Surface | What It Returns |
|---|---|---|---|
| `provenance_ancestry` | `escurel provenance ancestry <page_id>` | `provenance_ancestry` | Multi-hop upstream causes (`--direction up`) or downstream dependents (`--direction down`), filterable by `--relation` and `--max-hops` |
| `provenance_path` | `escurel provenance path <from_page> <to_page>` | `provenance_ancestry` (with `to_page`) | `{reachable, path, depth}` showing whether one page reaches another within `max_hops` |
| `expectation_drift` | `escurel provenance drift [--skill <id>]` | `provenance_report` (`kind: "drift"`) | Decisions resting on a since-superseded expectation (orphaned decisions / lost context) |
| `abandoned_paths` | `escurel provenance abandoned [--skill <id>]` | `provenance_report` (`kind: "abandoned"`) | Dead-ended branches retired by `supersedes` or `abandons` (including overturned conclusions) |

> **Profile note:** `provenance_ancestry` is included in the default `< 8 KB` `personal` MCP profile. `provenance_report` (`drift` and `abandoned`) is available on the `agent` and `full` MCP profiles, and all four queries are always available via the `escurel provenance` CLI.

```sh
# Trace everything upstream of a decision
escurel provenance ancestry markdown/instances/decision/ship-full-base-model.md --direction up --max-hops 5

# Check if a decision traces back to a dataset
escurel provenance path markdown/instances/decision/ship-full-base-model.md markdown/instances/dataset/customer-events.md

# Surface orphaned decisions resting on superseded expectations
escurel provenance drift --format table

# List superseded or abandoned branches
escurel provenance abandoned --skill conclusion --format table
```

## Using `project-memory` Without a Custom App

Initialize a local workspace with the pack directly:

```sh
escurel init --pack project-memory
escurel up
```

Then point any MCP client at the workspace and load `[[skill::project-memory-assistant]]` to classify notes into the right entities, validate frontmatter before writing, and proactively flag `expectation_drift`.

## Next Steps

- Understand typed frontmatter and CAS updates in [Skills, Instances & Typed Wikilinks](/model/skills-and-instances/).
- Check exact tool availability in [MCP Tool Profiles & Reference](/reference/mcp-tools/).
- Read every provenance flag in the [CLI Command Reference](/reference/cli/).
