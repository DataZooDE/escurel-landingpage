---
title: MCP Tool Profiles & Reference
description: "Compare Escurel MCP tool profiles: personal (<8 KB, 10 tools), knowledge (21), agent (52), and full (110), with call examples and non-widening caps."
---

Large MCP tool catalogues consume thousands of prompt tokens on every model turn. Escurel bounds discovery overhead with four strictly nested **tool profiles** (`Personal < Knowledge < Agent < Full`) enforced in `crates/escurel-server/src/mcp/profile.rs`.

## Profile Comparison

| Profile | Tools Exposed | Discovery Payload | Target Audience |
|---|---|---|---|
| `personal` *(CLI / plugin default)* | `10` tools | `< 8 KB` (enforced at `< 8192` bytes in `crates/escurel-server/src/mcp/profile.rs` tests; strips `outputSchema` and verbose prose while preserving call-critical parameter docs) | AI clients for Solo and daily team recall (Claude Code, Claude Desktop, Codex, VS Code) |
| `knowledge` | `21` tools | Compact | Knowledge authoring, stored queries, blob download, validation, inbox triage, draft review |
| `agent` | `52` tools in server mode, `49` in Solo local mode (all `agent`-scope) | Medium | Autonomous background agents (`escurel-runner`), draft staging, changesets, Loro CRDT sessions, chat logs |
| `full` *(server ceiling default)* | `110` tools (`52` `agent` + `58` `admin`) | Full | Platform operators, tenant administration, skill-pack publishing, CI pipelines |
| `full` in `ESCUREL_MODE=local` *(Solo ceiling)* | `76` tools (`49` `agent` + `27` `admin`; `34` cloud-only tools excluded) | Reduced | Local Desktop, VS Code `.vsix`, and opt-in Solo `escurel-runner` |

### Non-Widening Security Guarantee

Set the server's ceiling with `ESCUREL_MCP_TOOL_PROFILE` (default `full` for bare HTTP `POST /mcp` requests without a selector). `escurel mcp`, `escurel connect`, and the official Claude/Codex plugins request `personal` (`10` tools, `< 8 KB`) by default; any HTTP client may narrow the profile per call via:

- Query parameter: `POST /mcp?profile=personal`
- HTTP header: `X-Escurel-Profile: knowledge`

Per-request selectors can only narrow, never widen, the server's configured ceiling. Role checks and ACLs apply independently: an agent-role token never receives `admin`-scope tools even under `full`.

### Solo Local Mode Tool Trim (`ESCUREL_MODE=local`)

In `ESCUREL_MODE=local`, the raw `/w/<workspace>/mcp` ceiling shrinks from `110` to **`76` tools** (`49` `agent` + `27` `admin`), excluding `34` cloud/multi-tenant tools that have no local equivalent (`LOCAL_MODE_EXCLUDED_TOOLS` in `crates/escurel-server/src/mcp/profile.rs`):

- **Tenant control plane (7):** `tenant_create`, `tenant_list`, `tenant_get`, `tenant_update`, `tenant_delete`, `tenant_export`, `tenant_import`
- **Cloud OIDC / bridge / external agent tokens (4):** `mint_agent_token`, `mint_user_token`, `issue_agent_token`, `revoke_agent_tokens` (`mint_run_token` stays enabled for Solo `escurel-runner`)
- **Cloud RBAC groups (3):** `add_group_member`, `remove_group_member`, `list_group_members`
- **Cloud quota, webhook, DuckLake & operator-only admin (10):** `admin_quota`, `admin_audit`, `admin_webhook_deliveries`, `admin_index_query`, `admin_delete_chat_history`, `admin_purge_events`, `admin_list_lanes`, `admin_lane_keys`, `admin_lane_blob`, `publish_snapshot`
- **Owned remote store mirror (10):** `store_status`, `store_sync`, `store_seed`, `store_resume`, `store_restore_page`, `store_adopt`, `store_take_over`, `store_original_ack`, `store_detach`, `file_store_proposal`

Exclusion is enforced on both `tools/list` and `tools/call` (post-alias resolution, returning JSON-RPC `-32001` with `data.code = "local_mode_restricted"`). Server mode (`ESCUREL_MODE=server`) keeps all `110` tools unchanged, and `?profile=personal` remains `10` tools (`< 8 KB`, enforced at `< 8192` bytes). In **Escurel Desktop**, both **Inspector → Tools** and **Runtime Details → MCP Tools & Apps** expose segmented **`Personal (10)` | `Knowledge (21)` | `All (76)`** filter pills and default to **`Personal (10)`** in Solo mode.

## The 10 Core Tools in `personal` (`< 8 KB`)

| Tool | Purpose | Key Parameters Preserved |
|---|---|---|
| `list_skills` | List Escurel skills (`kind: skill`) and their typed fields; a skill with open drafts also carries `open_draft_count` (present only when `> 0`) | *(none)* |
| `list_instances` | List pages of an Escurel skill with optional cursor pagination or frontmatter equality filter | `skill_id`, `cursor` (`null` means done) |
| `search` | Hybrid vector + BM25 full-text search across indexed pages and documents | `q` (single query) or `queries` (2–8 variants fused by RRF) |
| `resolve` | Resolve a `[[skill::id]]` wikilink to its target page | `wikilink` |
| `expand` | Read a page's frontmatter, body, blocks, outbound wikilinks, and `content_sha256` | `page_id` (`markdown/instances/<skill>/<slug>.md`), `full` (all document chunks) |
| `neighbours` | Traverse inbound or outbound wikilinks around a page | `page_id`, `direction` (`in` \| `out` \| `both`) |
| `update_page` | Create or overwrite a Markdown page (`autonomy: review\|confirm` returns `held_for_review`) | `page_id`, `base_sha256` (`content_sha256` from `expand`; `""` to create) |
| `delete_page` | Archive (soft-delete) a Markdown page | `page_id` |
| `ingest_upload` | Upload base64 file bytes (PDF, DOCX, PPTX, XLSX, MD, TXT) to extract and index a document | `content_type`, `bytes_b64`, `event_id` (idempotency key) |
| `provenance_ancestry` | Trace multi-hop provenance links up/down or check reachability to `to_page` | `page_id` (plus `to_page`, `direction`, `relations`, `max_hops`) |

### Concrete `search → resolve → expand` Call Pattern

Fetch compact hits with `search` first, resolve any wikilink if needed, and call `expand` (or `expand` with `full: true` for whole documents) only on the matching pages:

```json
{ "name": "search", "arguments": { "q": "DuckIR retrieval benchmark", "skill": "decision", "k": 5 } }
{ "name": "expand", "arguments": { "page_id": "markdown/instances/decision/adopt-duckir.md" } }
```

## The +11 Tools Added in `knowledge` (`21` Total)

Includes all `10` `personal` tools plus:

| Tool | Purpose |
|---|---|
| `fetch_blob` | Fetch original uploaded file bytes (or a run transcript via `run_id`) |
| `validate` | Dry-run frontmatter, enum, and wikilink contract validation without writing |
| `capture_event` | Record a new immutable event into the inbox (`label_skill`) |
| `list_events` | Query event history by label, time range, or instance |
| `list_inbox` | List unassigned inbox events waiting for triage |
| `assign_event` | Assign an inbox event to an instance page |
| `query_instance` | Execute a stored query page |
| `list_drafts` | List open held drafts awaiting review |
| `diff_draft` | Compare a draft with its live target (frontmatter and block changes, `base_moved`) |
| `promote_draft` | Approve a draft through the `update_page` compare-and-swap path |
| `discard_draft` | Reject a draft without touching the canonical page |

Staging a draft explicitly with `create_draft` is `agent`-only. Under `personal` and `knowledge`, drafts arise when `update_page` is held by an `autonomy: review | confirm` skill.

## Agent Surface (`agent`, `52` Server / `49` Solo Tools)

Includes all `21` `knowledge` tools plus the remaining `31` `agent`-scope tools. Solo local mode excludes three of them (`mint_agent_token`, `file_store_proposal`, `store_restore_page`), which leaves `49`:

- **Identity & runs:** `whoami`, `start_operation`, `get_operation`, `list_lineage`, `get_run_tool_calls`, `put_run_transcript`, `report_progress`, `report_runner_status`, `list_runtimes`, `mint_agent_token`
- **Provenance reports:** `provenance_report` (`kind: "drift"` for `expectation_drift` and `kind: "abandoned"` for `abandoned_paths`)
- **Drafts, changesets & branches:** `create_draft`, `get_draft`, `list_changesets`, `promote_changeset`, `discard_changeset`, `create_branch`, `list_branches`, `merge_branch`, `abandon_branch`
- **Chat logs:** `append_message`, `list_messages`
- **Live Loro CRDT & pages:** `open_session`, `apply_op`, `close_session`, `move_page`, `write_instance`, `list_snapshots`, `list_op_authors`
- **Remote store proposals:** `file_store_proposal`, `store_restore_page`

## Full Operator Surface (`full`, `110` Server / `76` Solo Tools)

Adds the `58` `admin`-scope tools (gated by the `escurel:admin` role, except narrowly granted service roles such as `escurel:runner` for `claim_event` / `renew_claim` / `mint_run_token` and `escurel:bridge` for `mint_user_token`):

- **Tenancy & packs:** `tenant_create`, `tenant_list`, `tenant_get`, `tenant_update`, `tenant_delete`, `tenant_export`, `tenant_import`, `export_pack`, `import_pack`, `list_packs`, `unsubscribe_pack`, `rebase_pack`, `submit_promotion`
- **Auth & groups:** `mint_run_token`, `mint_user_token`, `issue_agent_token`, `revoke_agent_tokens`, `add_group_member`, `remove_group_member`, `list_group_members`
- **Event & runner ops:** `claim_event`, `renew_claim`, `admin_purge_events`, `admin_delete_chat_history`, `admin_webhook_deliveries`
- **Index, storage & migration:** `purge_page`, `rebuild`, `compact_lanes`, `migrate_kind`, `publish_snapshot`, `embedding_reload`, `attach_external`, `admin_quota`, `admin_audit`, `admin_index_query`, `usage_report`, `admin_list_lanes`, `admin_lane_keys`, `admin_lane_blob`
- **External connectors & credentials:** `register_credential`, `list_credentials`, `delete_credential`, `validate_bindings`, `create_sql_instance`, `register_endpoint`, `list_endpoints`, `delete_endpoint`, `validate_endpoints`, `describe_endpoint`, `create_remote_instance`
- **Remote store mirror controls:** `store_status`, `store_sync`, `store_seed`, `store_resume`, `store_adopt`, `store_take_over`, `store_original_ack`, `store_detach`

## MCP Apps (`ui://`, SEP-1865)

Alongside JSON tools, `escurel-server` embeds 7 self-contained single-file HTML MCP App bundles (`crates/escurel-server/src/mcp/ui_resources.rs`, built from `packages/escurel-ui/dist/mcp-apps/`) advertised via `resources/list` and fetched via `resources/read` using MIME type `text/html;profile=mcp-app` (extension `io.modelcontextprotocol/ui`).

Every resource returns `_meta.ui.csp` with empty `connectDomains: []` and `resourceDomains: []` so views render offline with zero external network calls. Embedding these UI resources does not enlarge `tools/list`: `?profile=personal` stays at `10` tools and strictly `< 8192` bytes.

| Resource URI | View | Associated Tools |
|---|---|---|
| `ui://escurel/explorer.html` | Knowledge Explorer | `search`, `list_skills`, `list_instances` |
| `ui://escurel/page.html` | Page View (frontmatter, body, provenance) | `expand` |
| `ui://escurel/skill.html` | Skill View (schema, fields, instances) | *(resource URI)* |
| `ui://escurel/review.html` | Draft Review (approve / discard) | `update_page`, `get_draft`, `list_drafts` |
| `ui://escurel/inspector.html` | Inspector (runtimes, bindings, credentials, endpoints, webhooks) | `list_runtimes`, `validate_bindings`, `validate_endpoints`, `list_credentials`, `list_endpoints`, `admin_webhook_deliveries` |
| `ui://escurel/run.html` | Run View (tool calls, lineage, events) | `get_run_tool_calls`, `list_lineage`, `list_events` |
| `ui://escurel/inbox.html` | Inbox (triage, capture, assign events) | `list_inbox`, `capture_event`, `assign_event` |

## Next Steps

- Wire AI clients with the appropriate profile in [Connect Claude Desktop, Codex, VS Code & MCP](/guides/mcp-and-clients/).
- See the MCP Apps and the profile filter inside the native app in [Escurel Desktop UI & Visual Tour](/guides/desktop-ui/).
- Install bundled plugin workflows in [Claude Code & Codex Plugins](/guides/claude-code-plugin/).
- Inspect provenance graph queries in [Data Science Project Memory & Provenance](/model/project-memory/).
