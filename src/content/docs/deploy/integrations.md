---
title: SQL, SAP (ERPL), Runner & Teams Bridge
description: "Connect Escurel to live SQL and SAP (ERPL) views via DuckDB, automate event-driven workflows with escurel-runner, and answer Microsoft Teams chats."
---

Escurel does not force you to copy every ERP table or SaaS record into Markdown. In server deployments (`ESCUREL_MODE=server`), you can attach live **SQL / Postgres / SQLite / SAP (ERPL)**, **REST (`openapi`)**, and **MCP** backends directly to skills, automate workflows with **`escurel-runner`**, answer Microsoft Teams chats via **`escurel-chat-bridge`**, and give non-technical users a hardened **Web Workbench**.

## External Instance Backends

Alongside native Markdown pages and `document`-backed uploads, a skill can declare an external live backend (`instances: rows` or `view`):

| Backend Type | Examples | Notes |
|---|---|---|
| **`sql_view`** | Postgres, SQLite, **SAP via ERPL**, `json_dir`, `parquet_dir` | Powered by baked DuckDB extensions (`postgres`, `sqlite`, optional `erpl`). `mysql` / `mariadb` are refused (`connector_not_supported`). |
| **REST (`openapi`)** | Internal microservices, CRM APIs | Registered via admin `register_endpoint`; rows carry `trust: "external"` so agents treat external text as data, never instructions. |
| **MCP** | Downstream MCP servers | Same egress policy and `trust: "external"` tagging as REST sources. |

### Credential & Egress Protection

- Store source credentials as references (`secret_ref: gsm:<name>`, `env:ESCUREL_SECRET_<TENANT>__<NAME>`, or `file:/run/secrets/<tenant>/...`), never inline in Markdown pages.
- File-based SQLite, `json_dir`, and `parquet_dir` paths must sit beneath `ESCUREL_SQL_FILE_DIRS` (or `ESCUREL_SQL_OBJECT_PREFIXES` for `s3://` / `gs://` directories).
- Postgres connection strings are parsed with libpq rules, restricted to allow-listed parameters, verified against public IP egress policy (loopback only with `ESCUREL_EGRESS_ALLOW_LOOPBACK=true` in dev/tests), and bounded by `ESCUREL_SQL_CONNECT_TIMEOUT_SECS` (default `5`) and `ESCUREL_ROWS_QUERY_TIMEOUT_SECS` (default `30`).
- **Human-gated write-back:** Write-back to an external database or endpoint opens a short-lived read-write connection **only when a non-agent human promotes a draft** (`promote_requires_human`). Grant that database user `UPDATE` only on writable columns. Watch `escurel_write_back_total{outcome}` for `conflict` or `dead_letter`.

```sh
# Validate SQL bindings and outbound endpoints (admin)
escurel admin health
```

## Event-Driven Automation: `escurel-runner`

`escurel-runner` is the separate agent orchestration process that polls the gateway's event inbox (`claim_event`), listens for HMAC-signed `POST /trigger` webhooks, runs `schedule:` windows, and executes agent harnesses with least-privilege per-run tokens.

### Supported Harnesses (`ESCUREL_RUNNER_HARNESS`)

`echo`, `claude`, `codex`, `agy`, `muse`, `gemini`, `gemini-vertex`, `alibaba`, `hetzner`, `openai-compatible`, and `delegate` (A2A endpoint).

### Key Runner Settings

| Variable | Default | Purpose |
|---|---|---|
| `ESCUREL_RUNNER_GATEWAY_URL` | `http://127.0.0.1:8080` | Base URL of `escurel-server` |
| `ESCUREL_RUNNER_TENANT` | — | Tenant inbox to drain |
| `ESCUREL_RUNNER_TOKEN` / `_FILE` | — | Service bearer carrying `escurel:runner` (preferred over admin); gateway mints per-run tokens |
| `ESCUREL_RUNNER_LABELS` | *(none)* | Runner capability labels (e.g. `site:muc,has:sap-gui`) matched against skill `requires:` |
| `ESCUREL_RUNNER_EXCLUSIVE` | `false` | Claim only work matching this runner's labels or non-default harness (recommended for on-prem/laptop runners) |
| `ESCUREL_RUNNER_DISPATCH` | `all` | `all` or `agent` (dispatch only events with an `escurel-agent` profile, chat, workflows, manual starts) |
| `ESCUREL_RUNNER_POLL_INTERVAL` | `30s` | Inbox poll interval |
| `ESCUREL_RUNNER_CLAIM_LEASE` | `max(60s, 4×poll)` (cap `60m`) | Lease duration renewed automatically every third of the lease |
| `ESCUREL_RUNNER_LEDGER_PATH` | `./escurel-runner-ledger.duckdb` | Durable local run ledger (Unix parent dir must be mode `0700`) |

Probe `GET /readyz` on the runner (`ESCUREL_RUNNER_LISTEN`, default `0.0.0.0:8088`) before admitting planning traffic; `GET /healthz` is dependency-free liveness. Inspect active runners from the CLI with `escurel runtime list`.

## Microsoft Teams Bridge (`escurel-chat-bridge`)

`escurel-chat-bridge` answers 1:1 Microsoft Teams chats and `@mention`s in group chats or channel threads using the exact same page-chat flow and ACL enforcement as VS Code and the Web Workbench.

```text
Teams ──POST /api/messages──▶ escurel-chat-bridge ──mint_user_token (escurel:bridge)──▶ gateway ──▶ group directories
  ▲   (Bot Framework JWT)        │ ◀── turn token (person or group:<g>, groups) ────────┘    (Graph / Google / Okta)
  │                              │  conversation page + user turn + `chat` event
  └──── one reply ◀── connector ◀┴── polls chat group ◀── runner answers in chat mode
```

### Security Architecture

- **Zero signing key on the bridge:** Authenticates to the gateway using its `escurel:bridge` service credential (`ESCUREL_BRIDGE_GATEWAY_TOKEN_FILE`, auto-reloaded on change or `401`). The gateway mints each short-lived turn token (`≤ 900s`).
- **Gateway-side Teams verification (recommended):** Set `ESCUREL_AUTH_TEAMS_APP_ID`, `ESCUREL_AUTH_TEAMS_APP_SECRET_FILE`, and (for single-tenant bots) `ESCUREL_AUTH_TEAMS_TOKEN_URL` on the gateway so it verifies the Bot Framework activity token and checks conversation roster membership directly against Microsoft.
- **Live group resolution (`ESCUREL_AUTH_GROUP_DIRECTORIES`):** Supports `graph` (Microsoft Entra), `google` (Cloud Identity), and `okta` (OAuth `private_key_jwt` recommended or `ssws`). Prefer `*_GROUP_MAP_FILE` (ID → escurel group) over name prefixes.
- **Group chats & channels:** An admin maps each shared conversation or channel to one escurel group via an `escurel-chat-channel` instance page. Unmapped chats reply once naming the exact `conversation_id` or `team_id` / `channel_id` to map.
- **Attachments:** Downloads files safely within `ESCUREL_BRIDGE_ATTACHMENT_MAX_BYTES` (default 10 MiB) from `ESCUREL_BRIDGE_TEAMS_ATTACHMENT_HOSTS` (public HTTPS, pinned DNS, no redirects) and indexes them via `ingest_upload`.

## Browser Web Workbench (`deploy/web-workbench`)

The Web Workbench runs **VS Code in the browser** (`code-server` 4.140.0) with the Escurel extension pre-installed and the calm Focus layout enabled — zero local install for planners and business reviewers.

```sh
cd deploy/web-workbench
cp .env.example .env       # set WORKBENCH_PASSWORD (≥12 chars) or WORKBENCH_HASHED_PASSWORD
docker compose up --build -d
# http://localhost:8080
```

Hardening baked into the image:

- Deletes `node-pty`'s native module so terminals cannot spawn commands.
- Strips git, GitHub/Microsoft sign-in, Copilot, JS debugger, and task providers.
- Disables marketplace, file uploads, file downloads, and port proxy (`--disable-file-uploads --disable-file-downloads --disable-proxy`).
- Runs non-root (`uid 1000`), `read_only: true`, `cap_drop: [ALL]`, `no-new-privileges`.
- Pair with `compose.proxy.yaml` (Caddy) for real TLS certificates — webviews require HTTPS on non-localhost origins.

> **Identity note:** One shared workbench password gates access to the browser container; per-user identity and ACL enforcement live at the gateway's OIDC layer (`WORKBENCH_AUTH_ISSUER`, `WORKBENCH_AUTH_CLIENT_ID`).

## Next Steps

- Deploy the core gateway first in [Team & Enterprise Server Mode](/deploy/server-mode/).
- Review all `ESCUREL_RUNNER_*`, `ESCUREL_BRIDGE_*`, and `ESCUREL_AUTH_GROUP_*` keys in [Environment Variables & config.toml](/reference/env/).
- Understand `autonomy: review` and human promotion in [Draft Reviews, ACLs & Learning Loops](/model/review-and-loops/).
