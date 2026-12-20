---
title: "Deployment Tiers: Solo, Hosted Team & Organisation"
description: "Compare Escurel's three tiers on one plain-Markdown architecture: Solo local mode, Hosted Escurel Cloud for teams (2-25), and Organisation self-hosted."
---

Escurel runs on **one unbroken plain-Markdown architecture** from a single laptop to multi-team infrastructure. Your canonical `markdown/` skills, linked instances, and `[[wikilinks]]` stay identical across every tier — nothing is rewritten or migrated as adoption grows.

## Side-by-Side Comparison

| Dimension | 01 · Solo *(1 person · Local)* | 02 · Team & Department *(2–25 people · Hosted, Recommended)* | 03 · Organisation *(Multi-team · Self-Hosted Custom)* |
|---|---|---|---|
| **Best for** | Individual knowledge base shared across every AI app you use | Teams sharing skills & playbooks with owner approval and zero server ops | Multi-team governed loops, custom VPC/on-prem, live ERP & SQL connectors |
| **How it starts** | 1-click inside Claude Desktop (`escurel.mcpb`), Claude Code, Codex, or Desktop Tray & CLI | Managed EU workspace provisioned on **Hosted Escurel Cloud** | Docker Compose, systemd, or Kamal/cloud VM (`ESCUREL_MODE=server`) |
| **Runtime & hosting** | Local loopback daemon (`127.0.0.1:8080`), works offline, zero Docker | Managed by DataZoo GmbH in **EU / Frankfurt** | Your own Linux VM, Kubernetes, VPC, or sovereign cloud |
| **Storage & sync** | Clean `~/Escurel/<workspace>/` plain `.md` + `blobs/`; OneDrive / Drive / Dropbox / Obsidian / `PeerMirror` across your devices | Managed shared workspaces with live Loro CRDT & zero sync-conflict ops | `fs`, `s3`, `gcs`, `duckvfs` (SharePoint/GDrive), optional DuckLake + Postgres |
| **Authentication & ACLs** | OS-local `0600` bearer token (loopback-only guard) | **SSO / OIDC** (Entra ID, Google Workspace, Okta) + pre-retrieval ACLs | Multi-issuer OIDC JWT, group RBAC, scoped agent & per-run tokens |
| **Governance & review** | `base_sha256` CAS edits + visible multi-device conflict alerts | **Owner-approval diff queues** (`autonomy: review`) + full decision history | Multi-team approval queues, event inbox cascades, KPI evals, `four-eyes` mirror |
| **Live data connectors** | Local documents (PDF, DOCX, PPTX, XLSX, MD) | Shared documents & team integrations | Live **SQL, Postgres, SAP (ERPL)**, REST/MCP backends, `escurel-runner`, Teams bridge |
| **Portability / exit** | Plain files on your disk | Seamless move from `~/Escurel` + full plain-Markdown export anytime | Full canonical `markdown/` + `blobs/` ownership on your storage |

## Which Tier Should You Pick?

### 01 · Solo (`1 person` — Local, zero-friction)

Choose **Solo** when:

- You want personal memory shared across **Claude Desktop, Claude Code, Codex, ChatGPT, and VS Code** in under three minutes.
- You want zero Docker, zero API keys required (`$0` offline BM25), and clean `~/Escurel/<workspace>/` folders with zero hidden clutter.
- You sync your own laptops via OneDrive, Google Drive, Dropbox, Obsidian, or `PeerMirror`.

Start with [Install Escurel](/start/install/) or dive into [Solo Local Mode (`ESCUREL_MODE=local`)](/deploy/local-mode/).

### 02 · Team & Department (`2–25 people` — Hosted Escurel Cloud, Recommended)

Choose **Team & Department (Hosted)** when:

- Two to twenty-five teammates want shared skills and linked instances where **agents draft and leads approve** (`autonomy: review` diff queues).
- You want **zero sync-conflict operations** and zero Docker or server maintenance.
- You want **SSO/OIDC**, pre-retrieval permissions, and **EU/Frankfurt hosting** with guaranteed zero lock-in (bring your `~/Escurel` files in, export plain Markdown anytime).

Continue to [Team & Department — Hosted Escurel Cloud](/deploy/hosted-team/).

### 03 · Organisation (`Multi-team` — Self-Hosted Custom)

Choose **Organisation (Self-Hosted)** when:

- Multiple departments (Ops, Finance, Engineering) need custom VPC / on-premises hosting, multi-issuer OIDC RBAC, and strict outbound egress controls.
- Autonomous background agents (`escurel-runner`) should drive event inbox cascades under role-scoped tokens and KPI governance.
- You connect live **SQL / Postgres / SAP (ERPL)** row backends, Microsoft Teams (`escurel-chat-bridge`), S3/GCS object storage, or multi-reader DuckLake clusters.

Continue to [Organisation — Self-Hosted Server Mode](/deploy/server-mode/) and [SQL, SAP (ERPL), Runner & Teams Bridge](/deploy/integrations/).

## Upgrading Without Rewriting Your Knowledge

Because `markdown/` and `blobs/` are always canonical:

- **Solo → Team & Department (Hosted):** Import your existing `~/Escurel/<workspace>/` folder directly into Hosted Escurel Cloud, switch `ESCUREL_SERVER` in your AI clients, and turn on `autonomy: review` on shared skills.
- **Team & Department → Organisation (Self-Hosted):** Export your canonical plain-Markdown archive at any time, deploy `ESCUREL_MODE=server` on your own infrastructure, attach live SQL/SAP backends, and connect your corporate OIDC issuer.

## Next Steps

- [Solo Local Mode (`ESCUREL_MODE=local`)](/deploy/local-mode/)
- [Team & Department — Hosted Escurel Cloud](/deploy/hosted-team/)
- [Organisation — Self-Hosted Server Mode](/deploy/server-mode/)
- [Desktop Tray, VS Code Extension & TUI](/deploy/vscode-and-tui/)
- [SQL, SAP (ERPL), Runner & Teams Bridge](/deploy/integrations/)
