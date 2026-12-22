---
title: "Deployment Tiers: Solo, Hosted Team & Organisation"
description: "Compare Escurel's three deployment tiers: Solo local mode, Hosted Escurel Cloud (Early Access) for 2–25 people, and self-hosted Organisation servers."
---

Every Escurel tier reads and writes the same canonical `markdown/` and `blobs/` file layout. What changes between tiers is coordination, access control, live connectors, and who operates the server.

## Side-by-Side Comparison

| Dimension | Solo *(1 person · Local)* | Team & Department *(2–25 · Hosted Cloud)* | Organisation *(Multi-team · Self-Hosted)* |
|---|---|---|---|
| **Status & hosting** | Available now · Local machine (`127.0.0.1:8080`) | Early Access · Managed in EU / Frankfurt (DataZoo GmbH) | Available now · Your VM, VPC, Kubernetes, or on-prem |
| **How it starts** | `escurel.mcpb`, Claude Code/Codex plugin, Escurel Desktop, or CLI | Provisioned workspace via Early Access onboarding | Docker Compose or systemd (`ESCUREL_MODE=server`) |
| **Storage & sync** | `~/Escurel/<workspace>/`; cloud folder or `PeerMirror` | Managed tenant storage with Loro CRDT sessions | `fs`, `s3`, `gcs`, `duckvfs`, optional DuckLake + Postgres |
| **Auth & ACLs** | Local `0600` bearer token (loopback guard) | SSO / OIDC (Entra, Google, Okta) + pre-retrieval ACLs | Multi-issuer OIDC, group RBAC, scoped agent/run tokens |
| **Governance** | `base_sha256` CAS + local `autonomy: review` drafts + conflict alerts | Owner-approval diff queues (`autonomy: review`) | Multi-team queues, event cascades, `four-eyes` mirror |
| **Data sources** | Local documents (PDF, DOCX, PPTX, XLSX, MD) | Shared team documents and Markdown skills | Live SQL, Postgres, SAP (ERPL), REST/MCP, `escurel-runner`, Teams |
| **Operational owner** | You (local daemon, offline-capable, no Docker) | DataZoo GmbH (backups, patching, TLS) | Your ops team (upgrades, OIDC, backups, monitoring) |
| **Exit / portability** | Plain files directly on disk | Tarball export compatible with `escurel restore` or server import | Canonical `markdown/` + `blobs/` on your own storage |

## Selection Criteria & Trade-Offs

### Solo (`1 person` — Local)

Choose **Solo** when one person wants shared memory across Claude Desktop, Claude Code, Codex, ChatGPT, and VS Code with no server infrastructure, offline BM25 search (`$0`), and plain files under `~/Escurel/<workspace>/`.

- **Trade-offs:** Local draft queue only (no multi-user OIDC RBAC or shared team queue), and multi-device sync relies on cloud folders or `PeerMirror`, which surface conflict copies if you edit the same page offline on two laptops.
- **Start here:** [Install Escurel](/start/install/) or [Solo Local Mode (`ESCUREL_MODE=local`)](/deploy/local-mode/).

### Team & Department (`2–25 people` — Hosted Escurel Cloud, Early Access)

Choose **Hosted Escurel Cloud** when 2–25 teammates share skills and linked instances, need `autonomy: review` diff queues so leads approve agent drafts, and want SSO/OIDC without running Linux servers or resolving cloud-folder sync conflicts.

- **Trade-offs:** Currently in **Early Access** (onboarding via request form). Runs on DataZoo-managed EU/Frankfurt infrastructure, so it does not support custom VPC peering, private-network SQL/SAP (ERPL) connectors, or multi-department (>25) custom RBAC hierarchies.
- **Start here:** [Team & Department — Hosted Escurel Cloud](/deploy/hosted-team/).

### Organisation (`Multi-team` — Self-Hosted)

Choose **Organisation (Self-Hosted)** when multiple departments require VPC or on-premises hosting, multi-issuer OIDC RBAC, outbound egress restrictions, live SQL/Postgres/SAP (ERPL) backends, `escurel-runner` event cascades, Microsoft Teams integration, or multi-reader DuckLake scaling.

- **Trade-offs:** Your platform team owns container/VM lifecycle, stop-first upgrades (or DuckLake + Postgres operations), OIDC configuration, TLS termination, and backup verification.
- **Start here:** [Organisation — Self-Hosted Server Mode](/deploy/server-mode/) and [SQL, SAP (ERPL), Runner & Teams Bridge](/deploy/integrations/).

## Tier Transitions & Real Upgrade Costs

Your canonical `markdown/` skills, instances, `[[wikilinks]]`, and `blobs/` move between tiers without rewriting schemas or content. Plan for the operational changes at each boundary:

- **Solo → Team & Department (Hosted):** Import your `~/Escurel/<workspace>/` files into the hosted workspace, add `autonomy: review` and `acl:` headers to shared skills, configure your OIDC provider, and update `ESCUREL_SERVER` in each teammate's AI clients.
- **Team & Department → Organisation (Self-Hosted):** Export a canonical `.tar.gz` archive of `markdown/` and `blobs/`, deploy `ESCUREL_MODE=server` on your infrastructure, import via `escurel admin tenant import` (or `ESCUREL_SEED_DIR`), configure corporate OIDC claims, and attach any SQL/SAP connectors or `escurel-runner` processes.
- **Hosted → Solo:** Export the same `.tar.gz` archive and run `escurel restore` into a local workspace.

## Next Steps

- [Solo Local Mode (`ESCUREL_MODE=local`)](/deploy/local-mode/)
- [Team & Department — Hosted Escurel Cloud](/deploy/hosted-team/)
- [Organisation — Self-Hosted Server Mode](/deploy/server-mode/)
- [Escurel Desktop, VS Code Extension & TUI](/deploy/vscode-and-tui/)
- [SQL, SAP (ERPL), Runner & Teams Bridge](/deploy/integrations/)
