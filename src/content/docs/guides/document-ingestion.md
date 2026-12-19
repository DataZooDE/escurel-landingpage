---
title: Ingest PDF, DOCX, PPTX, XLSX & Markdown
description: Extract and chunk PDF, Word, PowerPoint, Excel, and Markdown folders recursively with escurel ingest while preserving original files cleanly in blobs/.
---

Escurel lets you keep both plain Markdown notes and rich binary documents (PDFs, Word docs, slide decks, spreadsheets) inside one searchable workspace — while preserving every original file untouched under `blobs/`.

## How document ingestion works

Workspaces seeded with [`personal-kb`](/model/personal-kb/) include a `document`-backend skill (`markdown/skills/document.md`). When you ingest a file:

1. The original binary or text file is stored under `blobs/`.
2. A canonical Markdown **overlay page** is created under `markdown/instances/<skill>/<slug>.md` with YAML frontmatter linking to the blob.
3. Text is extracted, chunked, and indexed into DuckDB 2.0.1 for **BM25** and optional **DuckIR** hybrid search.

### Supported formats & automatic MIME inference

When `--content-type` is omitted, Escurel infers the MIME type from each file's extension:

- **Office & PDF:** `.pdf`, `.docx`, `.pptx`, `.xlsx`
- **Markdown & text:** `.md`, `.txt`, `.csv`, `.json`, `.html`, `.xml` (and common text/office formats)

## CLI ingestion (`escurel ingest`)

```sh
# Single file (MIME type inferred from extension)
escurel ingest ./reports/q4-review.pdf

# Multiple files and directories recursively
escurel ingest ./notes/ ./reports/q4-review.pdf --recursive

# Script / CI mode: exit non-zero if any file fails (summary is still emitted)
escurel ingest ./archive/ --recursive --fail-on-error

# Override MIME type, display title, or handling skill
escurel ingest ./export.dat --content-type text/plain --title "Q4 Export" --skill document
```

| Flag | Short | Purpose |
|---|---|---|
| `--recursive` | `-r` | Recursively walk directories passed as input paths. |
| `--fail-on-error` | — | Exit non-zero if any file fails during batch ingest (JSON summary is still emitted). |
| `--content-type <mime>` | — | Override MIME type inference (e.g. `application/pdf`, `text/plain`). |
| `--title <text>` | — | Set display title (in multi-file mode, defaults to each file's name). |
| `--skill <name>` | — | Pin the handling `document`-backend skill instead of resolving from MIME type. |

After ingesting, verify searchability immediately:

```sh
escurel search "q4 revenue" --skill document --k 5 --format table
```

## MCP ingestion (`ingest_upload`)

The `ingest_upload` tool is included in the default `< 8 KB` `personal` MCP profile. It accepts base64-encoded file bytes (`bytes_b64`), `content_type`, and an optional idempotency key (`event_id`) for safe retries.

- **Use `ingest_upload`** when a file is small or already available inside an agent session.
- **Prefer `escurel ingest`** via shell for large PDFs or multi-file folder trees so file bytes stream directly over HTTP without inflating the LLM context window.

## Practical gotchas

- **Requires a `document`-backend skill:** If ingest reports no matching document skill, run `escurel skill list` to confirm a skill declares the `document` backend and accepts the target MIME type.
- **Ignored junk & symlink safety:** Recursive `escurel ingest` skips system clutter (`.DS_Store`, `Thumbs.db`, temporary Office `~$*` lock files, `.git/`) and guards against symlink escapes.
- **Plain Markdown in synced folders:** `.md` files dropped directly into a workspace's `markdown/` folder (or `--sync-dir`) are picked up automatically by the local folder watcher — you only need `escurel ingest` for binary documents (PDF/DOCX/PPTX/XLSX) or when pushing to a remote server.
- **Reading full documents via MCP:** Use `expand(page_id=..., full=true)` when an agent genuinely needs all extracted chunks of a document instance instead of the default top-ranked preview.

## Next steps

- Tune BM25 vs hybrid DuckIR search: [Embeddings & search](/guides/embeddings-and-search/)
- Keep `markdown/` and `blobs/` safely backed up: [Backups & recovery](/guides/backups-and-recovery/)
