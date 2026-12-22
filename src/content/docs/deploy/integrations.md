---
title: SQL, SAP (ERPL), Runner & Teams Bridge
description: "Connect Escurel to live SQL and SAP (ERPL) views via DuckDB, automate event-driven workflows with escurel-runner, and bridge Microsoft Teams chats."
---

In server deployments (`ESCUREL_MODE=server`), you do not need to duplicate every ERP table or SaaS record into Markdown. Skills can bind directly to live SQL / Postgres / SQLite / SAP (ERPL), REST (`openapi`), and MCP backends, trigger background automation through **`escurel-runner`**, answer Microsoft Teams chats via **`escurel-chat-bridge`**, and expose a hardened browser Web Workbench.

## External Instance Backends

Alongside native Markdown pages and `document`-backed uploads, a skill can declare an external live backend (`instances: rows` or `view`):

| Backend Type | Examples | Notes |
|---|---|---|
| **`sql_view`** | Postgres, SQLite, SAP via ERPL, `json_dir`, `parquet_dir` | Uses compiled DuckDB extensions (`postgres`, `sqlite`, optional `erpl`). `mysql` and `mariadb` are refused (`connector_not_supported`). |
| **REST (`openapi`)** | Internal microservices, CRM APIs | Registered via admin `register_endpoint`; returned rows carry `trust: "external"` so agents treat external text as untrusted data. |
| **MCP** | Downstream MCP servers | Subject to the same egress rules and `trust: "external"` tagging as REST endpoints. |

### Credential, Egress & Write-Back Guardrails

- Reference credentials via `secret_ref: gsm:<name>`, `env:ESCUREL_SECRET_<TENANT>__<NAME>`, or `file:/run/secrets/<tenant>/...`; never embed secrets in Markdown pages.
- File-based SQLite, `json_dir`, and `parquet_dir` sources must reside under `ESCUREL_SQL_FILE_DIRS` (or `ESCUREL_SQL_OBJECT_PREFIXES` for `s3://` / `gs://`).
- Postgres connection strings use libpq parsing with allow-listed parameters, public-IP egress validation, and explicit timeouts (`ESCUREL_SQL_CONNECT_TIMEOUT_SECS` default `5`, `ESCUREL_ROWS_QUERY_TIMEOUT_SECS` default `30`).
- **Human-gated write-back:** External write-back opens a short-lived read-write connection only when a non-agent human promotes a draft (`promote_requires_human`). Grant that database user `UPDATE` strictly on writable columns and alert on `escurel_write_back_total{outcome}` (`conflict` or `dead_letter`).

:::caution[Never enable loopback egress in production]
Keep `ESCUREL_EGRESS_ALLOW_LOOPBACK=false` outside local tests. Enabling it bypasses the SSRF guard and lets outbound SQL, REST, or MCP connectors reach localhost services or cloud metadata proxies.
:::

Validate SQL bindings and outbound endpoints with the admin MCP tools `validate_bindings` and `validate_endpoints` (also shown in **Inspector**). The CLI probe below checks only gateway liveness and version, not connectors:

```sh
escurel admin health
```

## Event-Driven Automation: `escurel-runner`

`escurel-runner` is a separate worker process that polls the gateway's event inbox (`claim_event`), accepts HMAC-signed `POST /trigger` webhooks, evaluates `schedule:` windows, and runs configured **runner harnesses** (`ESCUREL_RUNNER_HARNESS`) with short-lived per-run tokens. For Solo local mode, the same runner ships bundled and **off by default** via `escurel runner up|down|status|detect` (see [Solo Local Mode](/deploy/local-mode/#opt-in-solo-local-runner-escurel-runner)).

### Supported Runner Harnesses (`ESCUREL_RUNNER_HARNESS`)

`echo`, `claude`, `codex`, `agy`, `muse`, `gemini`, `gemini-vertex`, `alibaba`, `hetzner`, `openai-compatible`, and `delegate` (A2A endpoint).

### Key Runner Settings

| Variable | Default | Purpose |
|---|---|---|
| `ESCUREL_RUNNER_GATEWAY_URL` | `http://127.0.0.1:8080` | Base URL of `escurel-server` |
| `ESCUREL_RUNNER_TENANT` | — | Tenant inbox to drain |
| `ESCUREL_RUNNER_TOKEN` / `_FILE` | — | Service bearer carrying `escurel:runner` (avoid admin tokens); gateway mints per-run tokens |
| `ESCUREL_RUNNER_LABELS` | *(none)* | Capability labels (e.g. `site:muc,has:sap-gui`) matched against skill `requires:` |
| `ESCUREL_RUNNER_EXCLUSIVE` | `false` | Claim only work matching this runner's labels or non-default harness (recommended for on-prem runners) |
| `ESCUREL_RUNNER_DISPATCH` | `all` | `all` or `agent` (dispatch only events with an `escurel-agent` profile, chat, workflows, manual starts) |
| `ESCUREL_RUNNER_POLL_INTERVAL` | `30s` | Inbox poll interval |
| `ESCUREL_RUNNER_CLAIM_LEASE` | `max(60s, 4×poll)` (cap `60m`) | Claim lease renewed automatically every third of the lease |
| `ESCUREL_RUNNER_LEDGER_PATH` | `./escurel-runner-ledger.duckdb` | Durable local run ledger (Unix parent directory must be mode `0700`) |

Probe `GET /readyz` on the runner (`ESCUREL_RUNNER_LISTEN`, default `0.0.0.0:8088`) before routing traffic; `GET /healthz` is dependency-free liveness. List registered runners from the CLI with `escurel runtime list`.

## Microsoft Teams Bridge (`escurel-chat-bridge`)

`escurel-chat-bridge` answers 1:1 Microsoft Teams chats and `@mention`s in group chats or channels using the same page-chat flow and ACL checks as VS Code and the Web Workbench.

```text
Teams ──POST /api/messages──▶ escurel-chat-bridge ──mint_user_token (escurel:bridge)──▶ gateway ──▶ group directories
  ▲   (Bot Framework JWT)        │ ◀── turn token (person or group:<g>, groups) ────────┘    (Graph / Google / Okta)
  │                              │  conversation page + user turn + `chat` event
  └──── one reply ◀── connector ◀┴── polls chat group ◀── runner answers in chat mode
```

### Security Architecture

- **No signing key on the bridge:** Authenticates to the gateway with its `escurel:bridge` service credential (`ESCUREL_BRIDGE_GATEWAY_TOKEN_FILE`, auto-reloaded on change or `401`). The gateway mints each short-lived turn token (`≤ 900s`).
- **Gateway-side Teams verification:** Set `ESCUREL_AUTH_TEAMS_APP_ID`, `ESCUREL_AUTH_TEAMS_APP_SECRET_FILE`, and (for single-tenant bots) `ESCUREL_AUTH_TEAMS_TOKEN_URL` on the gateway so it verifies the Bot Framework activity token and checks conversation roster membership directly against Microsoft.
- **Live group resolution (`ESCUREL_AUTH_GROUP_DIRECTORIES`):** Supports `graph` (Microsoft Entra), `google` (Cloud Identity), and `okta` (`private_key_jwt` preferred over `ssws`). Prefer `*_GROUP_MAP_FILE` (ID → escurel group) over name prefixes.
- **Group chats & channels:** An admin maps each shared conversation or channel to one escurel group via an `escurel-chat-channel` instance page. Unmapped chats reply once naming the exact `conversation_id` or `team_id` / `channel_id` to map.
- **Attachments:** Downloads files within `ESCUREL_BRIDGE_ATTACHMENT_MAX_BYTES` (default 10 MiB) from `ESCUREL_BRIDGE_TEAMS_ATTACHMENT_HOSTS` (public HTTPS, pinned DNS, no redirects) and indexes them via `ingest_upload`.

## Browser Web Workbench (`deploy/web-workbench`)

The Web Workbench runs VS Code in the browser (`code-server`) with the Escurel extension pre-installed and the Focus layout enabled so planners and business reviewers need no local install.

```sh
cd deploy/web-workbench
cp .env.example .env       # set WORKBENCH_PASSWORD (≥12 chars) or WORKBENCH_HASHED_PASSWORD
docker compose up --build -d
# http://localhost:8080
```

Container hardening:

- Deletes `node-pty`'s native module so integrated terminals cannot spawn commands.
- Removes git, GitHub/Microsoft sign-in, Copilot, JS debugger, and task providers.
- Disables marketplace, file uploads, file downloads, and port proxy (`--disable-file-uploads --disable-file-downloads --disable-proxy`).
- Runs non-root (`uid 1000`), `read_only: true`, `cap_drop: [ALL]`, `no-new-privileges`.
- Pair with `compose.proxy.yaml` (Caddy) for TLS—VS Code webviews require HTTPS on non-localhost origins.

:::caution[Shared container password is not user identity]
`WORKBENCH_PASSWORD` gates container entry only and is shared across users. Do not rely on it for authorization: configure per-user OIDC authentication and ACL enforcement at the gateway (`WORKBENCH_AUTH_ISSUER`, `WORKBENCH_AUTH_CLIENT_ID`), and terminate TLS in front of the container on any non-localhost host.
:::

## Next Steps

- Deploy the core gateway first in [Organisation — Self-Hosted Server Mode](/deploy/server-mode/).
- Review all `ESCUREL_RUNNER_*`, `ESCUREL_BRIDGE_*`, and `ESCUREL_AUTH_GROUP_*` keys in [Environment Variables & config.toml](/reference/env/).
- Understand `autonomy: review` and human promotion in [Draft Reviews, ACLs & Learning Loops](/model/review-and-loops/).
