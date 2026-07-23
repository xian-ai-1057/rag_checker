# RAG QA 品質審核台 · RAG QA Review Console

A single-page tool for reviewing the quality of a RAG (Retrieval-Augmented
Generation) agent's answers. Reviewers load a batch of question / answer /
reference records, triage each one against a fixed label taxonomy, edit the
answer, flag items for follow-up, and record correction notes — all in the
browser, with no backend.

This is the implementation of the Claude Design source
[`QA Review.dc.html`](design/QA%20Review.dc.html).

![Default view](design/preview-default.png)

## Run it

`index.html` is fully self-contained — open it directly:

```bash
# just open the file
xdg-open index.html          # Linux
open index.html              # macOS

# …or serve it (recommended, so the browser will read local Excel files)
python3 -m http.server 8000  # then visit http://localhost:8000/
```

No build step and no install. The only network dependencies are Google Fonts
(Noto Sans TC / IBM Plex Mono) and [SheetJS](https://sheetjs.com/) for
`.xlsx` parsing, both loaded from a CDN. Everything else runs offline; the app
boots with a built-in sample dataset so it is usable even without a file.

## What it does

- **Batch overview** — progress ring (reviewed / total) and a live count per
  label across the whole batch.
- **Record list** with full-text search (question / answer / reference / id),
  a reviewed-status segmented control (全部 / 待處理 / 已處理), a label filter,
  sort by pending-first or severity, and a "reference completely empty"
  (retrieval-failure) quick filter.
- **Detail panel** — question, the agent answer (inline editable, marked
  `已修正` once changed), collapsible reference sources with an explicit
  empty-source warning, and a quick-diagnosis box.
- **Review actions** — one-click label override, flag for follow-up, mark as
  processed, and a free-text correction / audit note.

### Label taxonomy

| # | Label | Meaning | System diagnosis |
|---|-------|---------|------------------|
| 1 | 完全正確 | Retrieval + generation both fine | keep as high-quality corpus |
| 2 | 資料源錯誤 | Retriever error | fix / backfill the knowledge base |
| 3 | 摘要有誤 | Generator error (sources were correct) | record the correct summary for fine-tuning |
| 4 | AI胡言亂語 | Hallucination / format collapse | check temperature, system prompt, model stability |
| 5 | 其他 | Unclassifiable | describe in the note for engineering to triage |

Each record carries a **BU self-assessment** (`buLabel`); the reviewer's
override (`reviewLabel`) takes precedence when set. The effective label drives
the batch statistics, filters, and the severity sort.

![Detail with empty-reference warning](design/preview-detail.png)

## Loading your own data

Click **上傳 Excel** and pick an `.xlsx`, `.xls`, or `.csv` file. The first
sheet is parsed and column headers are matched loosely (case-insensitive,
whitespace / underscore / parentheses ignored, prefix match). Recognised
columns:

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
self-assessment falls back to `其他`. A reference cell left blank is surfaced
as an empty / retrieval-failure source.

> Review state (labels, flags, edits, notes) lives in memory only — it is not
> persisted or exported yet. Reloading or re-uploading resets it.

## Project layout

```
index.html               ← the app (standalone, vanilla JS)
design/
  QA Review.dc.html       ← original Claude Design source (dc-runtime component)
  support.js              ← the dc-runtime that renders the .dc.html
  preview-default.png     ← rendered screenshots
  preview-detail.png
```

## Implementation notes

The design source under `design/` is authored for Claude's `dc-runtime`
(`DCLogic` + `sc-if` / `sc-for` / `{{ }}` bindings, compiled to React by
`support.js`). `index.html` reproduces the same UI and behaviour in
dependency-free vanilla JS so it runs anywhere without the proprietary runtime:

- The `renderVals()` view model is ported one-to-one into `computeView()`, and
  every handler, filter, and diagnostic mirrors the original logic.
- Rendering is a full rebuild on each state change (matching the design's
  React data-flow); focus and caret position are preserved across rebuilds for
  the search box and the editable text areas.
- Component props (`accentColor`, `showDiagnostics`, `listDensity`) are applied
  at their design defaults.
