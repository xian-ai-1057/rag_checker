# RAG QA Review Console

A local web application for human review of RAG answers. It turns an Excel or CSV batch of questions, answers, and references into a review queue where a reviewer can distinguish retrieval problems from answer problems, record corrections, and export the results.

## What is implemented

- Batch search, label and review-status filters, severity sorting, and missing-reference indicators
- A fixed review taxonomy, answer editing, follow-up flags, completion tracking, and correction notes
- SQLite persistence for annotations, keyed by the batch signature
- Excel export using a defined set of supported input fields and review columns; arbitrary original columns are not preserved

The application uses FastAPI and Jinja2 for server-rendered pages and HTML fragments. A small browser script handles fragment swaps and keyboard shortcuts, so there is no frontend package installation or build step. A built-in sample batch supports local exploration.

## Status and validation

This is a single-user, single-active-batch local tool. The active batch and UI state live in memory; saved annotations survive restarts. There is no server-side multi-user synchronization. Diagnostic hints support human triage and do not automatically validate answer correctness.

[CI](.github/workflows/ci.yml) currently checks Python byte-compilation, application import, and a basic Excel export/import smoke test. It does not provide browser end-to-end coverage.

Follow the [quick start](#quick-start), review the [input format](#loading-your-own-data), or inspect the [project layout](#project-layout) and [architecture notes](#architecture-notes).

## Quick start

```bash
pip install -r requirements.txt
uvicorn app.main:app --host 0.0.0.0 --port 8000
```

Then open <http://localhost:8000/>. `python -m app` also works and honours the
`HOST` / `PORT` environment variables. Add `--reload` during development.

The app opens with a built-in sample batch, so it's usable immediately.

## What it does

- **Batch overview** — reviewed/total progress ring and a live count per label.
- **Record list** with full-text search (question / answer / reference / id), a
  reviewed-status segmented control (全部 / 待處理 / 已處理), a label filter,
  sort by pending-first or severity, a "reference completely empty"
  (retrieval-failure) quick filter, and 🚩 flagged / ● retrieval-failure counts.
- **Detail panel** — question, inline-editable agent answer (marked `已修正`
  once changed), collapsible reference sources with explicit empty-source
  warnings, and a colour-coded quick-diagnosis box.
- **Review actions** — one-click label override, flag for follow-up, mark as
  processed, and a free-text correction / audit note.
- **Persistence** — every annotation (verdict, flag, done, note, edited answer)
  is auto-saved to a local SQLite file (`data.db`), keyed by a signature of the
  batch, so it survives restarts and re-uploads. "重設本批次" clears a batch's
  saved state.
- **Export** — 匯出結果 downloads an `.xlsx` with a fixed set of supported
  record fields, up to four references, and review outcomes (BU label, verdict,
  final label, flag, done, note, corrected answer). Arbitrary original columns
  and their original ordering are not preserved.
- **Keyboard shortcuts** for fast reviewing (press `?` for the list).

### Label taxonomy

| # | Label | Meaning | System diagnosis |
|---|-------|---------|------------------|
| 1 | 完全正確 | Retrieval + generation both fine | keep as high-quality corpus |
| 2 | 資料源錯誤 | Retriever error | fix / backfill the knowledge base |
| 3 | 摘要有誤 | Generator error (sources were correct) | record the correct summary for fine-tuning |
| 4 | AI胡言亂語 | Hallucination / format collapse | check temperature, system prompt, model stability |
| 5 | 其他 | Unclassifiable | describe in the note for engineering to triage |

Each record carries a **BU self-assessment** (`bu_label`); the reviewer's
override (`review_label`) takes precedence when set. The effective label drives
the statistics, filters, and severity sort.

### Keyboard shortcuts

| Key | Action | Key | Action |
|-----|--------|-----|--------|
| `J` / `↓` | next record | `F` | toggle flag |
| `K` / `↑` | previous record | `D` | toggle done |
| `1`–`5` | set / clear verdict | `E` | edit answer |
| `/` | focus search | `?` | shortcut help |
| `Esc` | cancel edit / close help | | |

Shortcuts are suppressed while typing in an input/textarea (`Esc` still works).

## Loading your own data

Click **上傳 Excel** and pick an `.xlsx` or `.csv` file. The first sheet is
parsed and column headers are matched loosely (case-insensitive, whitespace /
underscore / parentheses ignored, prefix match). Recognised columns:

| Field | Accepted header aliases |
|-------|-------------------------|
| id | `id`, `編號` |
| question | `question`, `問題`, `使用者輸入` |
| answer | `Agent Answer`, `answer`, `回答`, `解答` |
| BU self-assessment | `BU自評標記`, `自評標記`, `滿意度` |
| response time | `Re time`, `回應耗時`, `相關度` |
| note | `資料修正說明`, `修正說明`, `備註` |
| references | `reference 0` … `reference 3` (also `ref 0` …) |

Unmatched rows still load — missing ids become `ROW-n`, and an unrecognised
self-assessment falls back to `其他`. A blank reference cell is surfaced as an
empty / retrieval-failure source.

## Project layout

```
app/
  main.py           ← FastAPI app: routes + HTML-fragment rendering
  __main__.py       ← `python -m app` entry point
  taxonomy.py       ← label taxonomy + severity
  models.py         ← Record / Ref + pure record derivations
  sample_data.py    ← built-in sample batch
  selectors.py      ← filters, sort, batch stats
  diagnostics.py    ← quick-diagnosis heuristics
  importer.py       ← Excel / CSV → records (openpyxl + csv)
  exporter.py       ← records → Excel bytes (openpyxl)
  persistence.py    ← SQLite annotation save/load
  state.py          ← in-memory app state + persistence wiring
  templates/        ← Jinja2 page + fragment templates
  static/           ← styles.css + app.js (the fragment-swap transport)
requirements.txt    ← fastapi, uvicorn, jinja2, openpyxl, python-multipart
```

## Architecture notes

- **Server renders everything.** All business logic — importing, filtering,
  stats, diagnostics, export, persistence — lives in Python. The browser sends
  small POSTs and swaps the returned HTML fragments in by element id; there is
  no client-side view logic beyond that transport and the keyboard shortcuts.
- **State.** This is a single-user, single-active-batch local tool. The current
  batch and ephemeral UI state (search, filters, selection) live in memory;
  only annotations are persisted, to `data.db` (override the path with the
  `RAG_DB` environment variable). There is no server-side multi-user sync.
