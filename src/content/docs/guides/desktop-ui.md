---
title: Escurel Desktop UI & Visual Tour
description: "Tour Escurel Desktop in 12 real screenshots: Knowledge Explorer, draft diffs, AI client setup, search models, runtime details, and local agent runs."
---

Escurel Desktop is a native window onto the local daemon. It owns no data: pages stay in `~/Escurel/<workspace>/` as Markdown, the index stays in DuckDB, and every action goes through the same HTTP and MCP interfaces the CLI and your AI clients use. You can close Desktop, or never install it, without losing anything.

All images on this page are captures of the running app against a sample supplier-planning workspace. To install it, see [Solo Quickstart](/start/quickstart/) or [Packages & source](/start/install/).

## Overview & Default Window

Desktop opens at `1220×780` and can shrink to `900×640`. **Overview** answers three questions: which workspace is active, whether the daemon is healthy, and what to do next.

<figure class="doc-shot">
  <img src="/images/ui/desktop-overview.png" width="1220" height="780" loading="lazy" decoding="async" alt="Escurel Desktop Overview: personal workspace with personal-kb pack, 9 skills, 28 pages, offline keyword search, 0 sync conflicts, runner on with the echo harness, Quick Actions, and Try Asking Claude prompts." />
  <figcaption>Overview: the active workspace, four status figures, runner state, Quick Actions, and copyable prompts.</figcaption>
</figure>

- **`Running` status:** Click the pill at the top right, or the `Running · v1.0.0` footer at the bottom left, to open [Runtime Details](#runtime-details-processes-mcp-tools--apps-redacted-logs).
- **Workspace switcher:** The sidebar lists every workspace on the daemon. Selecting one changes the target of all views; `+` adds another.
- **Quick Actions:** Ingest files, connect an AI client, create a backup, or run a health check.
- **Try Asking Claude:** Prompts to copy into a connected client, for a first write, a first search, and a first ingest.

The walkthrough below goes from Overview into the Explorer, opens the compact context drawer, and ends at a draft waiting for approval.

<figure class="doc-shot">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="/images/ui/desktop-explore.png" />
    <source type="image/webp" srcset="/images/ui/walkthrough-explore-review.webp" />
    <img src="/images/ui/walkthrough-explore-review.gif" width="1040" height="664" loading="lazy" decoding="async" alt="Animated walkthrough: Overview, then the Knowledge Explorer, the Backlinks and Context drawer in a narrow window, and the structured draft diff." />
  </picture>
  <figcaption>Overview → Explore → <code>Backlinks &amp; Context</code> drawer → draft diff review.</figcaption>
</figure>

## Knowledge Explorer & Collapsed System Skills

**Explore** has three columns that follow Escurel's data model: skills and their instances, the selected page, and the page's context.

<figure class="doc-shot">
  <img src="/images/ui/desktop-explore.png" width="1220" height="780" loading="lazy" decoding="async" alt="Knowledge Explorer showing the SUP-05 Motors supplier page: skills tree and pending drafts on the left, typed fields and body in the center, provenance, 8 backlinks, and 11 outbound links on the right." />
  <figcaption>Explore: the <code>supplier</code> instance <code>SUP-05 Motors</code> with its typed fields, provenance, and 8 backlinks.</figcaption>
</figure>

- **Left — skills and drafts:** Your skills come first, each with an instance count. Escurel's built-in skills sit in a collapsed **System skills** group. **Pending Drafts** lists held writes, marked `Update` or `New`.
- **Center — the page:** **Page-as-UI** renders frontmatter as typed fields, driven by the skill's `fields:` contract. **Raw Markdown** shows and edits the file itself; saving passes `base_sha256`, so a concurrent change produces a conflict instead of an overwrite.
- **Right — context:** **Provenance** shows the governing skill, review policy, and content hash. **Backlinks** lists the pages that point here by title, and **Outbound Links** lists where this page points.

The pill above the title states the skill's write policy. `autonomy: auto` reads *Agent changes apply without review*; under `autonomy: review`, writes wait as drafts.

## Compact Window & Context Drawer

The Explorer adapts to its own width, not the screen's. A CSS container query (`@container (max-width: 860px)`) folds the right column into a **Context** button once the Explorer has `860px` or less. The button opens the same provenance, backlinks, and outbound links as an overlay drawer.

<figure class="doc-shot">
  <img src="/images/ui/desktop-explore-drawer.png" width="900" height="680" loading="lazy" decoding="async" alt="Escurel Desktop in a 900 by 680 window with the Backlinks and Context drawer open over the page, showing provenance and 8 backlinks." />
  <figcaption>A 900×680 window: the <code>Context</code> button opens <strong>Backlinks &amp; Context</strong> over the page, with no horizontal scrolling.</figcaption>
</figure>

Because this behavior belongs to the shared component, it also applies in a narrow VS Code panel or MCP host iframe.

## Structured Draft Diff & Review in Solo

A skill that declares `autonomy: review` or `autonomy: confirm` does not accept direct instance writes. In Solo local mode this holds for every caller: `update_page` stores the write as an open draft and leaves the canonical file unchanged. `list_skills` adds `open_draft_count` to a skill whenever it is above zero, so an AI client can tell you that reviews are waiting.

<figure class="doc-shot">
  <img src="/images/ui/desktop-draft-diff.png" width="1220" height="780" loading="lazy" decoding="async" alt="Draft diff for SUP-05 Lead-Time Mean Review: review summary with target, author, status, and base SHA, four frontmatter changes, one replaced body block, and Approve and Discard buttons." />
  <figcaption>A held update to a calibration proposal: four field changes and one replaced block, checked against its base SHA.</figcaption>
</figure>

The diff separates what changed by kind:

1. **Review summary** names the target page, author, status, and the base hash the draft was written against.
2. **Frontmatter changes** lists each field as old value → new value.
3. **Body changes** shows added, replaced, or removed blocks by block anchor.
4. **Raw proposed Markdown** expands to the complete file as it would be written.

**Approve** promotes the draft through the normal compare-and-swap path and is refused if the page has moved since. **Discard** closes the draft and touches nothing. For the policy side, see [Draft Reviews, ACLs & Learning Loops](/model/review-and-loops/).

## One-Click AI Clients & Document Ingestion

**AI Clients** writes the MCP configuration for Claude Desktop, Claude Code, Codex, and VS Code. It performs the same steps as `escurel connect`, and **Technical details** shows them.

<figure class="doc-shot">
  <img src="/images/ui/desktop-ai-clients.png" width="1220" height="780" loading="lazy" decoding="async" alt="AI Clients view with cards for Claude Desktop, Claude Code, Codex, and VS Code showing Installed and Connected status and Connect or Reconnect buttons." />
  <figcaption>AI Clients: detected clients, their connection state, and one button each.</figcaption>
</figure>

The VS Code card installs the `.vsix` embedded in the Escurel binary, so it needs no marketplace access. The package is self-contained at 1.53 MB, including the vendored `loro-crdt` runtime and the Escurel Calm Focus Mode theme. For manual setup, see [Connect Claude Desktop, Codex, VS Code & MCP](/guides/mcp-and-clients/).

**Ingest** accepts dropped files or whole folders: PDF, DOCX, PPTX, XLSX, Markdown, and plain text.

<figure class="doc-shot">
  <img src="/images/ui/desktop-ingest.png" width="1220" height="780" loading="lazy" decoding="async" alt="Ingest view with a drag-and-drop area for files or folders, Choose Files and Choose Folder buttons, a manual path field, and Recent Ingest Activity." />
  <figcaption>Ingest: drop files or folders, pick them, or type a path.</figcaption>
</figure>

Each original is stored unmodified in `blobs/`. Escurel writes a searchable Markdown overlay beside it, so search and links work without altering the source. See [Document Ingestion](/guides/document-ingestion/).

## Search & Models (Offline BM25 vs. Hybrid Semantic Search)

New workspaces use **Offline Keyword Search**: BM25 inside DuckDB, no API key, no network traffic. **Hybrid Semantic Search** adds embeddings from Gemini (default model `gemini-embedding-001`), OpenAI, or OpenRouter and fuses both rankings.

<figure class="doc-shot">
  <img src="/images/ui/desktop-search-models.png" width="1220" height="780" loading="lazy" decoding="async" alt="Search and Models view with Hybrid Semantic Search selected, Gemini as provider, a proposal to use GEMINI_API_KEY from the environment, and the Save and Restart Daemon button." />
  <figcaption>Search &amp; Models: Desktop found <code>GEMINI_API_KEY</code> in the environment and proposes it; nothing changes until you save.</figcaption>
</figure>

- **Key detection:** Desktop proposes a key it finds in the environment (`GEMINI_API_KEY`, `OPENAI_API_KEY`). You can decline it, paste another, or choose a key file.
- **Key storage:** Keys are saved in OS app data with mode `0600`, never under `~/Escurel/`.
- **Safe switch:** **Save & Restart Daemon** applies the change and rolls the configuration back if the daemon does not come up with it.
- **Failed key at boot:** If a hosted provider rejects its key, the daemon still starts and serves `fts_only` results. `/readyz` gives the reason in `components.embedding_diagnostic`.

Hybrid search sends page text to the provider you select. See [Embeddings & Hybrid Search](/guides/embeddings-and-search/) for providers, models, and re-embedding costs.

## Runtime Details (Processes, MCP Tools & Apps, Redacted Logs)

**Runtime Details** shows what is actually running on your machine, without a terminal.

<figure class="doc-shot">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="/images/ui/desktop-runtime-processes.png" />
    <source type="image/webp" srcset="/images/ui/walkthrough-runtime-workbench.webp" />
    <img src="/images/ui/walkthrough-runtime-workbench.gif" width="1040" height="664" loading="lazy" decoding="async" alt="Animated walkthrough: Runtime Details with processes, MCP tools and apps, and server log, then Search and Models, Runs and Harnesses, and the thread graph." />
  </picture>
  <figcaption>Runtime Details → Search &amp; Models → Runs &amp; Harnesses → Thread Graph.</figcaption>
</figure>

### Processes & Databases

<figure class="doc-shot">
  <img src="/images/ui/desktop-runtime-processes.png" width="1220" height="780" loading="lazy" decoding="async" alt="Processes and Databases tab: escurel-server and escurel-runner with PID, URL, embedding or harness, binary, and lock file, and a table listing config.toml, escurel.duckdb, its WAL, runner-ledger.sqlite, and the Markdown folder with sizes." />
  <figcaption>Both processes with PID, URL, binary, and lock file, above every file Escurel keeps on this machine.</figcaption>
</figure>

The table makes the storage boundary visible. `config.toml` sits in the OS config directory. The DuckDB index, its write-ahead log, the runner ledger, and the lock files sit in OS app data. Only the Markdown folder is yours to sync or back up. [Solo Local Mode](/deploy/local-mode/) lists the paths per platform.

### MCP Tools & Apps

<figure class="doc-shot">
  <img src="/images/ui/desktop-runtime-tools.png" width="1220" height="780" loading="lazy" decoding="async" alt="MCP Tools and Apps tab: workspace and personal-profile endpoints, seven ui:// app badges, and the tool table filtered to Personal, showing 10 of 76 tools." />
  <figcaption>Two endpoints, 7 MCP Apps, and the tool catalogue filtered to the default <code>personal</code> profile.</figcaption>
</figure>

The filter pills match the [MCP tool profiles](/reference/mcp-tools/): `Personal (10)`, `Knowledge (21)`, and `All (76)` in Solo. This is the exact list a client sees when it connects with that profile.

### Server Log & Runner Log

<figure class="doc-shot">
  <img src="/images/ui/desktop-runtime-logs.png" width="1220" height="780" loading="lazy" decoding="async" alt="Server Log tab with plain-text MCP request log lines and Refresh, Auto-refresh, Copy, and Reveal File buttons." />
  <figcaption>Server Log: plain text, anchored to the tail, with optional 3-second refresh.</figcaption>
</figure>

Both logs are stripped of ANSI codes, and bearer tokens and API keys are redacted before display, so **Copy** gives you text you can paste into an issue. Paths and page names remain; check them first.

## Opt-In Local Runner, Traced Runs & Thread Graph

The runner executes agent work in response to events. It is bundled but off by default:

```sh
escurel runner detect        # claude, codex, gemini, agy, pi (detect-only), echo
escurel runner up --harness claude
escurel-runner --version
```

`pi` is detected but cannot be started yet. `echo` is a built-in test harness that calls no model; the captures here use it. When a runner starts, two sidebar entries appear: **Inbox & Events** and **Runs & Harnesses**.

<figure class="doc-shot">
  <img src="/images/ui/desktop-runs.png" width="1220" height="780" loading="lazy" decoding="async" alt="Runs and Harnesses detail for a supplier run: one attempt of 2 seconds, and a numbered timeline of seven steps with durations and start offsets." />
  <figcaption>Detail &amp; Transcript: one attempt, seven steps, each with its duration and start offset.</figcaption>
</figure>

**Detail & Transcript** lists the attempts and then **What the agent did**, a numbered timeline of tool calls. Open a step to see its request and response, shortened and with credentials removed. **Trigger Run**, **Pause Runner**, and **Resume Runner** control execution.

<figure class="doc-shot">
  <img src="/images/ui/desktop-thread-graph.png" width="1220" height="780" loading="lazy" decoding="async" alt="Thread Graph with an event node, CUSUM alarm, linked by an arrow to a run node on sup-05, both marked done." />
  <figcaption>Thread Graph: a CUSUM alarm event and the run it triggered on <code>sup-05</code>.</figcaption>
</figure>

**Thread Graph** answers why a page changed. It traces `Event → Run → Draft/Page`, so you can follow a change back to the event that caused it. The run above wrote directly to a page; a run against a reviewed skill ends in a draft. See [the local runner](/deploy/local-mode/#opt-in-solo-local-runner-escurel-runner) for setup.

## Companion Surfaces: VS Code & MCP Apps

Desktop, the VS Code extension, and the MCP Apps render the same `@escurel/ui` Lit components. The terminal UI (`escurel ui`) has its own rendering but reads the same daemon. All of them work on the same canonical Markdown files, so an edit in one appears in the others.

The daemon also serves seven views as MCP Apps, following the 2026-01-26 MCP Apps specification. Hosts that support it can show them inline in a conversation. Each is a single offline HTML file whose CSP domain allowlists are empty, so it cannot load or send anything over the network by itself.

| MCP App | Shows | Desktop equivalent |
|---|---|---|
| `ui://escurel/explorer.html` | Skills, instances, and search | Explore |
| `ui://escurel/page.html` | One page: fields, body, provenance | Explore, center and right columns |
| `ui://escurel/skill.html` | One skill: schema, fields, instances | Explore, skill selected |
| `ui://escurel/review.html` | A draft diff with approve and discard | Structured Draft Diff |
| `ui://escurel/inspector.html` | Runtimes, bindings, credentials, endpoints | Inspector *(Settings → Developer Inspector)* |
| `ui://escurel/run.html` | Tool calls, lineage, and events of a run | Runs & Harnesses |
| `ui://escurel/inbox.html` | Event triage, capture, and assignment | Inbox & Events |

## Next Steps

- Compare the three human interfaces: [Escurel Desktop, VS Code Extension & TUI](/deploy/vscode-and-tui/)
- Look up tools, profiles, and `ui://` resources: [MCP Tool Profiles & Reference](/reference/mcp-tools/)
- Start a workspace: [Solo Quickstart](/start/quickstart/)
