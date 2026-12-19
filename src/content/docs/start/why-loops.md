---
title: Why Learning Loops Beat Chat Memory
description: Learn why typed Markdown skills and organisational learning loops outperform ephemeral chat memory and RAG-only stores for reliable, governed AI agents.
---

Most teams start AI adoption with chat threads and eventually bolt on a vector database (RAG). Both approaches hit a wall quickly: chat memory forgets *why* a decision held, and RAG-only stores retrieve disconnected text chunks with no schema, no ownership, and no way to improve rules over time.

Escurel pairs plain Markdown with typed skills and governed feedback loops so knowledge actually compounds.

## Where chat memory and RAG-only setups break down

| Approach | Strength | Failure mode in real work |
|---|---|---|
| **Chat memory** | Zero setup inside one tool | Trapped in a single vendor's session log; invisible to teammates; mixes stale guesses with settled decisions; blows up context windows. |
| **RAG-only vector store** | Finds vaguely similar paragraphs | No typed schema or link graph; cannot tell a superseded policy from an active one; overwrites or leaks content without pre-retrieval ACLs; locked inside a proprietary index. |
| **Escurel (Markdown + typed skills + loops)** | Simple local files on day one; governed at scale | Plain `.md` source of truth, `[[skill::slug]]` typed links, `base_sha256` CAS edits, `< 8 KB` MCP recall, and human-approved skill evolution. |

## Single-loop vs double-loop learning

In organisational learning theory, there is a crucial difference between *fixing an output* and *improving the rule that produced it*:

- **Single-loop learning (correcting within the rules):** An agent produces an answer using existing instructions; you spot a mistake in the chat and correct that one answer. Next week, another agent (or another teammate) hits the exact same trap because the underlying instruction never changed.
- **Double-loop learning (updating the rules themselves):** The correction flows back into the **typed skill contract** or canonical decision page. Once reviewed and promoted, *every* future session — human or agent — automatically operates on the improved rule and retains provenance showing *why* it changed.

### How Escurel turns double-loop learning into plain mechanics

| Step | In Escurel | Plain-file artefact |
|---|---|---|
| **1. Record** | Save events, notes, PDFs, and agent outcomes as canonical instances (`capture_event`, `escurel ingest`, `update_page`). | `markdown/instances/<skill>/<slug>.md` |
| **2. Ground & retrieve** | Agents query the `< 8 KB` MCP profile (`search → resolve → expand`) and check provenance links (`neighbours`, `provenance_ancestry`). | Typed `[[skill::slug]]` wikilinks |
| **3. Propose** | On skills marked `autonomy: review`, agents cannot silently rewrite truth — they stage a held draft or changeset (`create_draft`). | Held draft with `base_sha256` check |
| **4. Approve** | A person inspects the diff in VS Code, `escurel ui`, or the CLI (`escurel draft promote`) and merges what holds up. | Promoted skill or instance revision |
| **5. Remember why** | Provenance edges link every decision back to its supporting evidence and stakeholder expectations (`expectation_drift`, `abandoned_paths`). | Dual-graph provenance on DuckDB 2.0.1 |

## Why `< 8 KB` MCP beats dumping folders into context

Giving an LLM 60+ verbose tool definitions wastes thousands of prompt tokens *before the user even asks a question*. Escurel flips that default:

1. The `personal` MCP profile exposes **10 core tools under `< 8 KB`** total schema payload.
2. Agents call `search(q=..., k=5)` first to retrieve short ranked blocks — typically a few hundred tokens.
3. They call `expand(page_id=...)` only on the 1–3 pages actually needed to answer accurately.
4. When updating a page, `base_sha256` optimistic locking prevents silent clobbering across devices or teammates.

If a workflow genuinely needs validation, events, stored queries, drafts, or operator controls, you opt in to [`knowledge`, `agent`, or `full`](/guides/mcp-and-clients/) — and per-request `?profile=` headers can only narrow, never widen, the server's cap.

## Buy the harness. Own the knowledge.

Models, editors, and agent frameworks change every quarter. When your knowledge base is plain Markdown with YAML frontmatter and open `[[wikilinks]]`, switching clients (Claude Code, Claude Desktop, VS Code, Codex, or a future runtime) takes one command — and your institutional memory stays intact on your own disk or cloud drive.

## Next steps

- See the 5-skill starter ontology: [Personal KB pack](/model/personal-kb/)
- Explore dual-graph provenance and expectation drift: [Project memory](/model/project-memory/)
- Dive into `autonomy: review`, ACLs, and Loro CRDT sessions: [Review & loops](/model/review-and-loops/)
- Try Escurel locally right now: [3-minute quickstart](/start/quickstart/)
