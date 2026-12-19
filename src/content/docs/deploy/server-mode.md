---
title: Team & Enterprise Server Mode
description: "Deploy multi-tenant Escurel servers via Docker Compose or systemd with OIDC RBAC, scoped agent tokens, S3/GCS, DuckLake, and governed review queues."
---

Server mode (`ESCUREL_MODE=server`, the default for `escurel-server`) runs Escurel as a production HTTP/WebSocket gateway with OIDC authentication, group-based RBAC, outbound egress protection, Prometheus metrics, OTLP tracing, and optional S3/GCS or DuckLake storage.

## Enterprise Guardrails in Server Mode

`ESCUREL_MODE=server` enforces strict boundaries at boot — invalid or unsafe settings refuse to start rather than silently falling back:

- **Refuses `ESCUREL_MIRROR_MODE=peer`:** Ownerless peer cloud sync is permitted **only** in `ESCUREL_MODE=local`. Server deployments must use the default `ESCUREL_MIRROR_MODE=four-eyes` (single-owner marker + store proposals).
- **Refuses `ESCUREL_LOCAL_TOKEN_FILE`:** Server mode uses OIDC JWT verification (`ESCUREL_AUTH_OIDC_ISSUER`) rather than a shared desktop token file.
- **Refuses multi-workspace local configs:** Each server process hosts one gateway tenant (`ESCUREL_TENANT`) or a multi-tenant setup managed through admin APIs.
- **Stop-first single-writer DuckDB:** Do **not** run rolling restarts or multiple writer replicas against the same single-file `escurel.duckdb`. Stop the old container first, or enable DuckLake (`ESCUREL_INDEX_BACKEND=ducklake`) with `ESCUREL_ROLE=writer` (one writer guarded by `ESCUREL_WRITER_LEASE=on`) plus read-only `ESCUREL_ROLE=reader` replicas.
- **Out-of-the-box JSON logs & metrics:** `ESCUREL_LOG_FORMAT=auto` emits structured JSON on stdout, and Prometheus `/metrics` listens on `ESCUREL_OBSERVABILITY_METRICS_LISTEN` (default `0.0.0.0:9090`).

## Deploy with Docker Compose

The repository includes a baseline Compose setup under `deploy/compose/` with a persistent `/data` volume and zero external substrate dependencies:

```sh
cd deploy/compose
cp .env.example .env          # configure OIDC auth, embeddings, ports
docker compose up -d --build
curl -fsS http://127.0.0.1:8080/healthz
```

Run `./smoke.sh` to verify build, startup, and restart health checks. Remember to deploy **stop-first** when upgrading and snapshot the `/data` volume while stopped (`tar -C /data -czf backup.tar.gz tenants/<t>`).

## Deploy with systemd on a Linux VM

Create `/etc/systemd/system/escurel.service`:

```ini
[Unit]
Description=escurel knowledge-base server
After=network-online.target
Wants=network-online.target

[Service]
Type=exec
User=escurel
Group=escurel
EnvironmentFile=/etc/escurel/escurel.env
ExecStart=/usr/local/bin/escurel-server
KillSignal=SIGTERM
TimeoutStopSec=30
Restart=on-failure
RestartSec=5
NoNewPrivileges=true
ProtectSystem=strict
ProtectHome=true
ReadWritePaths=/var/lib/escurel
StateDirectory=escurel

[Install]
WantedBy=multi-user.target
```

Store secrets in a root-only `/etc/escurel/escurel.env` (`chmod 600`):

```sh
ESCUREL_MODE=server
ESCUREL_SERVER_DATA_DIR=/var/lib/escurel
ESCUREL_SERVER_LISTEN_HTTP=0.0.0.0:8080
ESCUREL_STORAGE_BACKEND=fs

# Embeddings (use gemini/openai/openrouter, zero, or --features embeddinggemma build)
ESCUREL_EMBEDDING_PROVIDER=gemini
ESCUREL_GEMINI_API_KEY=<secret>
ESCUREL_EMBEDDER_REQUIRED=true

# OIDC authentication & RBAC
ESCUREL_AUTH_OIDC_ISSUER=https://auth.example.com/realms/main
ESCUREL_AUTH_OIDC_AUDIENCE=escurel
ESCUREL_AUTH_TENANT_CLAIM=tenant
ESCUREL_AUTH_ADMIN_ROLE_CLAIM=roles
ESCUREL_AUTH_ADMIN_ROLE_VALUE=escurel:admin
ESCUREL_WRITE_ACL=enforce

# Observability
ESCUREL_OBSERVABILITY_OTLP_ENDPOINT=http://127.0.0.1:4317
ESCUREL_OBSERVABILITY_METRICS_LISTEN=0.0.0.0:9090
```

Enable and monitor the unit:

```sh
sudo systemctl daemon-reload
sudo systemctl enable --now escurel.service
journalctl -u escurel.service -f
```

## OIDC RBAC, Agent Tokens & Run Tokens

Configure one primary issuer (`ESCUREL_AUTH_OIDC_ISSUER`) and optional additional trusted issuers (`ESCUREL_AUTH_OIDC_ISSUER_2`, `_3`, …). Built-in service roles keep automation least-privileged:

- `escurel:admin` — full tenant administration and operator MCP tools.
- `escurel:operator` — cross-tenant registry, export, and import operations.
- `escurel:runner` — claims inbox events, writes runner status, and calls `mint_run_token` (never admin).
- `escurel:bridge` — chat bridge service credential allowed to call `mint_user_token`.

To mint short-lived tokens from the gateway, configure an RSA private key (`ESCUREL_AUTH_SIGNING_KEY`):

```sh
# Issue and revoke scoped tokens for external agent profiles (admin)
escurel agent token issue scribe --ttl 30d
escurel agent token revoke scribe

# Mint a delegated run token scoped to a person/skill/run
escurel run mint-token --help
```

Set `ESCUREL_CURSOR_KEY` (at least 32 bytes, e.g. `openssl rand -hex 32`) identically across every replica when running readers alongside a writer so pagination cursors remain valid across nodes.

## Storage Backends: S3, GCS, DuckVFS & DuckLake

### Lane Store (`ESCUREL_STORAGE_BACKEND`)

- `fs` — local filesystem (default, ideal for Docker volumes and VM disks).
- `s3` — AWS S3 or S3-compatible stores (Hetzner Object Storage, RustFS, MinIO) via `ESCUREL_STORAGE_S3_BUCKET`, `ENDPOINT`, `REGION`, `PREFIX`, `ACCESS_KEY_ID`, `SECRET_ACCESS_KEY`.
- `gcs` — Google Cloud Storage via `ESCUREL_STORAGE_GCS_BUCKET`, `PREFIX`, and optional `CREDENTIALS_PATH` (defaults to ADC).
- `duckvfs` — SharePoint (`sharepoint://...`) or Google Drive (`gdrive://...`) Shared Drive backends via `ESCUREL_STORAGE_DUCKVFS_*`.

### Lake-Backed Multi-Reader Scaling (`ESCUREL_INDEX_BACKEND=ducklake`)

Switch from `single-file` to `ducklake` to decouple one writer from horizontally scalable readers:

```sh
ESCUREL_INDEX_BACKEND=ducklake
ESCUREL_ROLE=writer                      # or "reader" on read-only replicas
ESCUREL_DUCKLAKE_CATALOG_DSN="host=pg.internal dbname=escurel user=escurel password=..."
ESCUREL_DUCKLAKE_DATA_PATH="s3://escurel-lake/prod"   # or gs://... / local dir
ESCUREL_CHAT_BACKEND=postgres            # or ducklake
ESCUREL_EVENTS_BACKEND=postgres          # or ducklake
ESCUREL_SNAPSHOT_REFRESH_SECS=30         # reader poll interval
ESCUREL_SNAPSHOT_KEEP=5
```

If `ESCUREL_CRDT_PG_DSN` is unset, Loro CRDT ops default to the catalog Postgres DSN.

## Operational Probes & Alerting

| Endpoint | Gate On | Notes |
|---|---|---|
| `GET /healthz` | `200 OK` | Liveness, dependency-free |
| `GET /version` | `200 OK` | Returns `ESCUREL_VERSION` |
| `GET /readyz` | **Body JSON**, not just HTTP code | Returns `503` if store/indexer/embedder is down; `200` with `notices[]` for `quarantined`, `semantic_search_disabled`, `unauthenticated_exposed`, or `pages_skipped` |
| `GET :9090/metrics` | Prometheus scrape | Watch `escurel_tenant_quarantined`, `escurel_migration_pending`, `escurel_semantic_search_enabled`, `escurel_egress_total{outcome="refused"}`, `escurel_write_back_total{outcome="dead_letter"}` |

> **Never expose an unauthenticated server.** If `ESCUREL_AUTH_OIDC_ISSUER` is unset on a non-loopback listener, `/readyz` emits `unauthenticated_exposed` and every caller acts as a tenant admin.

## Outbound Egress & Secret Hygiene

REST/MCP connectors and SQL row sources run behind strict operator-controlled egress rules:

- Leave `ESCUREL_EGRESS_ALLOW_LOOPBACK=false` in production (SSRF guard).
- Scope per-tenant secrets with `ESCUREL_SECRET_<TENANT>__<NAME>`, allow-listed `ESCUREL_SECRET_ENV_ALLOW`, and `ESCUREL_SECRET_FILE_DIRS` (default `/run/secrets`).
- Restrict `sqlite`, `json_dir`, and `parquet_dir` paths with `ESCUREL_SQL_FILE_DIRS` and object prefixes with `ESCUREL_SQL_OBJECT_PREFIXES`.

## Next Steps

- Connect external systems and chat bridges in [SQL, SAP (ERPL), Runner & Teams Bridge](/deploy/integrations/).
- Browse the full generated env var matrix in [Environment Variables & config.toml](/reference/env/).
- Review review queues and ACL enforcement in [Draft Reviews, ACLs & Learning Loops](/model/review-and-loops/).
