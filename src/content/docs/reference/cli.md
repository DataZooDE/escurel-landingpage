---
title: CLI Command Reference
description: "Complete Escurel CLI reference covering workspaces, document ingest, hybrid search, provenance queries, PeerMirror cloud sync, backups, and tokens."
---

The `escurel` CLI (`crates/escurel-cli`) is a thin HTTP/MCP client and local lifecycle manager. It emits stable JSON by default for scripts and AI clients; pass `--format table` for human-readable tables. Errors are written as JSON on `stderr` with a non-zero exit code.

## Common Command Sequences

```sh
# 1. Initialize a Solo workspace, start the daemon, and check workspace readiness
escurel init --pack personal-kb && escurel up && escurel status --format table

# 2. Search indexed pages, then expand one result for full content and content_sha256
escurel search "retrieval eval" --skill decision --format table
escurel page expand markdown/instances/decision/adopt-duckir.md

# 3. Recursively ingest PDF, Office, and Markdown files into document instances
escurel ingest ./reports/ --recursive --fail-on-error

# 4. Inspect and promote a held agent draft
escurel draft list --format table
escurel draft diff --draft <draft_id> && escurel draft promote --draft <draft_id>
```

## Global Flags

| Flag | Environment Variable | Purpose |
|---|---|---|
| `--server <url>` | `ESCUREL_SERVER` | Gateway HTTP endpoint (for example, `http://127.0.0.1:8080`) |
| `--token <token>` | `ESCUREL_TOKEN` | OIDC or local bearer token (hidden from env help output) |
| `--workspace <name>` | `ESCUREL_WORKSPACE` | Target workspace name in local multi-workspace mode (`/w/<name>`) |
| `--config <path>` | `ESCUREL_CONFIG` | Path to `config.toml` |
| `--format <json\|table>` | — | Output format (default: `json`) |
| `--json` | — | Shorthand for `--format json` |

## Local Lifecycle, Workspaces, Sync & Backups

| Command | Flags & Notes |
|---|---|
| `escurel init` | `--workspace <name>` (default `personal`), `--provider <zero\|gemini\|openai\|openrouter>` (default `zero`; configure additional providers such as `alibaba`, `openai-compatible`, or `embeddinggemma` via `config.toml` or `ESCUREL_EMBEDDING_PROVIDER` in [Environment Variables & config.toml](/reference/env/)), `--pack <personal-kb\|project-memory>`, `--sync-dir <path>`, `--listen <addr>` (default `127.0.0.1:8080`, falling back to `127.0.0.1:18420-18499` if busy), `--allow-non-loopback`, `--force` |
| `escurel workspace list` | List configured local workspaces |
| `escurel workspace add <name>` | `--pack <personal-kb\|project-memory>`, `--sync-dir <path>` |
| `escurel workspace use <name>` | Set the active default workspace |
| `escurel workspace remove <name>` | Remove workspace from `config.toml` (`--purge` deletes local data too) |
| `escurel up` | `--foreground`, `--confirm-reembed`, `--server-bin <path>` (`ESCUREL_SERVER_BIN`), `--timeout-secs <n>` (default `30`) |
| `escurel down` | Graceful loopback `POST /shutdown`; add `--force` to terminate if unresponsive |
| `escurel status` | Show local daemon lock state and per-workspace readiness |
| `escurel doctor` | Local environment, token permission, sync-conflict, and daemon diagnostics (`--server-bin <path>`) |
| `escurel backup` | Timestamped `.tar.gz` archive of canonical files (`markdown/`, `blobs/`, `config.toml`); `--out <path>`, `--keep <n>` (default `7`) |
| `escurel restore <archive>` | Restore canonical `markdown/` and `blobs/` from backup (`--force` to overwrite) |
| `escurel uninstall` | Remove local configuration and runtime data, keeping workspace folders by default: `--dry-run` (preview), `--yes` (skip the prompt), `--remove-workspaces` (also delete workspace content) |
| `escurel embedding status` | Show configured embedding provider and model from `config.toml` |
| `escurel embedding set` | `--provider <zero\|gemini\|openai\|openrouter>`, `--model <name>`, `--api-key-file <path>` (must live in OS app data, never inside `~/Escurel/`) |
| `escurel mirror login <onedrive\|gdrive>` | Configure ownerless `PeerMirror` cloud sync (RFC 8628 device-code OAuth): `--folder`, `--client-id`, `--device-name`, `--sync-secs`, `--dry-run` (plus `--device-code-url`, `--token-url`, `--api-base` overrides) |

### Opt-In Solo Local Runner (`escurel runner`)

Bundled alongside `escurel` and `escurel-server`, off by default. Auto-detects agent harnesses (`claude`, `codex`, `gemini`, `agy`, plus `pi` as detect-only and the built-in `echo`) and unlocks the Desktop Workbench when running:

| Command | Flags & Notes |
|---|---|
| `escurel runner detect` | Detect agent harnesses: `claude`, `codex`, `gemini` (executes via API key), `agy`, `pi` (detect-only), and `echo` (built-in test harness) |
| `escurel runner up` | `--harness <claude\|codex\|gemini\|agy\|echo>`, `--allow-harness <list>`, `--listen <addr>` (default free port in `127.0.0.1:18520-18599`), `--runner-bin <path>` (`ESCUREL_RUNNER_BIN`), `--poll-interval-secs <n>` (default `2`), `--timeout-secs <n>` (default `15`) |
| `escurel runner status` | Show local `escurel-runner` lock/process state and detected harnesses |
| `escurel runner down` | Stop local `escurel-runner` (`--force` to terminate if unresponsive) |
| `escurel-runner --version` | Print the bundled runner version without starting it |

## AI Clients & MCP Stdio Bridge

| Command | Flags & Notes |
|---|---|
| `escurel connect claude-code` | `--scope <user\|project>` (default `user`), `--profile <personal\|knowledge\|agent\|full>` (default `personal`), `--dry-run`, `--skill` / `--no-skill` |
| `escurel connect claude-desktop` | `--profile <personal\|knowledge\|agent\|full>` (default `personal`), `--config-path <path>`, `--dry-run` |
| `escurel connect codex` | Merge an MCP entry into the Codex `config.toml`: `--profile <personal\|knowledge\|agent\|full>` (default `personal`), `--config-path <path>`, `--dry-run` |
| `escurel connect vscode` | Install embedded `.vsix` and write user settings: `--code-bin <bin>` (default `code`), `--vsix <path>`, `--settings-path <path>`, `--dry-run` |
| `escurel mcp` | Concurrent JSON-RPC 2.0 stdio bridge: `--profile <personal\|knowledge\|agent\|full>` (default `personal`), `--autostart` (default `true`) / `--no-autostart`, `--auto-init` (initialize the default workspace first if none exists), `--server-bin <path>` |

## Search, Resolve, Identity & Ingestion

| Command | Flags & Notes |
|---|---|
| `escurel search <q>` | Hybrid DuckIR + BM25 search: `--k <n>` (default `10`), `--page-kind <any\|skill\|instance>` (default `any`), `--skill <id>` |
| `escurel resolve <wikilink>` | Resolve a `[[skill::slug]]` wikilink to its target page |
| `escurel whoami` | Show verified subject, tenant, and admin flag |
| `escurel ingest <paths...>` | Upload PDF, DOCX, PPTX, XLSX, MD, TXT files: `--content-type <mime>`, `-r` / `--recursive`, `--title <title>`, `--skill <id>`, `--fail-on-error` |

## Skills, Instances, Pages, Links & Provenance

| Command Group | Subcommands & Key Flags |
|---|---|
| `escurel skill` | `list` \| `export <skills...> [--as skill-md] [--out <dir>] [--pack] [--force]` \| `import <dir>` |
| `escurel instance` | `list --skill <id> [--order-by-at <dir>] [--limit <n>]` |
| `escurel page` | `expand <page_id>` \| `validate <page_id>` \| `update <page_id>` *(body from stdin)* \| `delete <page_id> [--base-version <v>]` \| `move <from> <to>` \| `purge <page_id>` \| `blob <page_id>` \| `snapshots <page_id>` \| `op-authors <page_id>` |
| `escurel link` | `neighbours <page_id> [--direction <in\|out\|both>] [--link-skill <id>] [--limit <n>]` |
| `escurel provenance` | `ancestry <page_id> [--direction <up\|down>] [--relation <rel>] [--max-hops <n>] [--as-of <ts>]` \| `path <from_page> <to_page> [--direction] [--relation] [--max-hops]` \| `drift [--skill <id>]` \| `abandoned [--skill <id>]` |

## Events, Runs, Agents & Runtimes

| Command Group | Subcommands & Key Flags |
|---|---|
| `escurel event` | `capture --title <t> [--source] [--mime] [--label-skill note] [--body] [--instance] [--at] [--event-id] [--provenance] [--kind]` \| `inbox [--limit <n>] [--include-system]` \| `list` \| `assign` |
| `escurel run` | `progress --step <s...>` \| `lineage` \| `transcript` \| `tool-calls` \| `usage --group-by <fields> [--since] [--until] [--skill]` *(admin)* \| `mint-token` |
| `escurel agent` | `token issue <agent> [--ttl <dur>]` *(admin)* \| `token revoke <agent>` *(admin)* |
| `escurel runtime` | `list` — show registered `escurel-runner` instances, runner harnesses (`ESCUREL_RUNNER_HARNESS`), labels, and online/stale status |

## Drafts, Branches & Changesets

| Command Group | Subcommands & Key Flags |
|---|---|
| `escurel draft` | `create --target <page_id> [--content] [--base-sha256] [--event]` \| `list [--limit <n>] [--full]` \| `diff --draft <id>` \| `promote --draft <id>` \| `discard --draft <id> [--reason <text>]` |
| `escurel branch` | `create --name <name>` \| `list` \| `merge --name <name>` \| `abandon --name <name> [--reason <text>]` |
| `escurel changeset` | `list [--limit <n>]` \| `promote --changeset <id>` \| `discard --changeset <id> [--reason <text>]` |

## Stored Queries, Chat, Live CRDT Sessions & Workflows

| Command Group | Subcommands & Key Flags |
|---|---|
| `escurel query` | `instance <query_ref> [--params <json>]` — execute a stored query |
| `escurel chat` | `append -g <group> [--role user] [--content] [--author] [--ts] [--metadata] [--msg-id] [--no-embed] [--page-revision-sha256]` \| `list -g <group> [--since] [--until] [--limit] [--cursor] [--direction desc]` |
| `escurel session` | `open [page_id \| --draft <draft_id>]` \| `apply <session> [--op <json>]` \| `close <session> [--no-commit]` |
| `escurel workflow` | `run <skill> [--run <id>] [--params <json>]` \| `status <run>` \| `stop <run>` |

## Operator Admin Commands (`escurel admin`)

Requires an admin-role token (except `health`, offline `pack verify`, and local `migrate-kind-files`):

| Command Group | Subcommands |
|---|---|
| `escurel admin health` | Gateway health probe |
| `escurel admin tenant` | `create --id <id> [--name]` \| `list` \| `get` \| `update` \| `delete` \| `export` \| `import` |
| `escurel admin pack` | `import --tenant <t> --in <path> [--manifest] [--allow-vertical-mismatch]` \| `rebase` \| `verify <input>` *(local, offline)* \| `unsubscribe` \| `list` \| `submit-promotion` \| `export` |
| `escurel admin audit` | `--tenant <t> [--scope <scope>]` |
| `escurel admin quota` | Show current quota usage and limits for a tenant (`--tenant <t>`; read-only) |
| `escurel admin delete-chat-history` | `--tenant <t> [--group] [--before-ts] [--author]` |
| `escurel admin purge-events` | `--tenant <t> --label <label> [--before] [--keep-latest] [--apply] [--allow-protected]` |
| `escurel admin attach-external` | Attach external backend |
| `escurel admin embedding-reload` | Retry loading the embedding provider |
| `escurel admin rebuild` | Rebuild derived DuckDB index from canonical Markdown (`--timeout-secs` supported) |
| `escurel admin compact-lanes` | Compact append lanes |
| `escurel admin migrate-kind` | Run `type:` → `kind:` migration against a quarantined tenant (`--timeout-secs` supported) |
| `escurel admin migrate-kind-files` | Offline file-tree `type:` → `kind:` migration helper (no gateway required) |

## Terminal UI

| Command | Notes |
|---|---|
| `escurel ui` | Launches the interactive terminal browser (skill → instance → page, search, workspace switcher, health, sync conflicts). See [Escurel Desktop, VS Code Extension & TUI](/deploy/vscode-and-tui/). |

## Next Steps

- Inspect MCP tool profiles and parameters in [MCP Tool Profiles & Reference](/reference/mcp-tools/).
- Configure defaults in [Environment Variables & config.toml](/reference/env/).
- Walk through first-run setup in [Solo Quickstart](/start/quickstart/).
