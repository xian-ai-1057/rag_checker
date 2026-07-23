# RAG QA 品質審核台 · RAG QA Review Console

A browser tool for reviewing the quality of a RAG (Retrieval-Augmented
Generation) agent's answers. Reviewers load a batch of question / answer /
reference records, triage each one against a fixed label taxonomy, edit the
answer, flag items for follow-up, and record correction notes. Review progress
is saved locally and the results export back to Excel. Pure front-end — no
backend.

Originally implemented from the Claude Design source
[`QA Review.dc.html`](design/QA%20Review.dc.html), now refactored into a
modular Vite project with tests and CI.

![Default view](design/preview-default.png)

## Quick start

```bash
npm install
npm run dev       # dev server at http://localhost:5173
npm run build     # → dist/index.html, one self-contained file
npm run preview   # serve the production build
npm test          # run the unit tests (Vitest)
```

`npm run build` inlines all JS/CSS into a single `dist/index.html` (via
`vite-plugin-singlefile`), so the production output is one file you can open or
host anywhere — preserving the original "just open it" ergonomics. The only
external dependencies at runtime are Google Fonts; `xlsx` is bundled in.

## Deploy with uvicorn

The app is fully static, so deployment is just "build, then serve `dist/`". A
tiny [Starlette](https://www.starlette.io/) app (`server.py`) does the serving
so it runs under uvicorn:

```bash
pip install -r requirements.txt   # starlette + uvicorn
npm run build                     # produces dist/index.html
uvicorn server:app --host 0.0.0.0 --port 8000
```

Then open <http://localhost:8000/>. `python server.py` also works and honours
the `HOST` / `PORT` environment variables. Rebuild with `npm run build`
whenever the app changes — the server always serves the latest `dist/`.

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
  is auto-saved to `localStorage`, keyed by a signature of the batch, so it
  survives reloads and re-uploads. "重設本批次" clears a batch's saved state.
- **Export** — 匯出結果 downloads an `.xlsx` of the batch with every original
  column plus the review outcome (BU label, verdict, final label, flag, done,
  note, corrected answer).
- **Keyboard shortcuts** for fast reviewing (press `?` for the list).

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
self-assessment falls back to `其他`. A blank reference cell is surfaced as an
empty / retrieval-failure source.

## Project layout

```
index.html               ← Vite entry (loads src/main.js)
vite.config.js            ← build + Vitest config (single-file output)
src/
  main.js                 ← wires store, actions, renderer, keyboard
  taxonomy.js             ← label taxonomy + severity
  sampleData.js           ← built-in sample batch
  store.js                ← state store + persistence integration
  actions.js              ← user actions bound to the store
  persistence.js          ← localStorage annotation save/load
  importer.js             ← Excel/CSV → records
  exporter.js             ← records → Excel download
  selectors.js            ← filters, effective label, batch stats
  diagnostics.js          ← quick-diagnosis heuristics
  viewModel.js            ← state → view model (ports the design's renderVals)
  render.js               ← full-rebuild renderer with focus preservation
  keyboard.js             ← global keyboard shortcuts
  dom.js                  ← tiny DOM builder
  styles.css              ← styles + interaction states
  components/             ← header / sidebar / detail / help builders
test/                     ← Vitest unit tests
design/                   ← original Claude Design source + screenshots
.github/workflows/ci.yml  ← CI: install, build, test
```

## Architecture notes

The design source under `design/` is authored for Claude's `dc-runtime`
(`DCLogic` + `sc-if` / `sc-for` / `{{ }}` bindings, compiled to React). The app
reproduces the same behaviour in dependency-free vanilla JS, structured as pure,
unit-testable modules:

- **Unidirectional data flow.** `store` holds state; `actions` mutate it;
  `viewModel.computeView` maps state → a flat view object; `render` rebuilds the
  DOM. This mirrors the design's React data-flow.
- **Focus preservation.** The renderer captures the focused field and caret
  before each rebuild and restores them after, so typing in the search box or
  text areas is never interrupted.
- **Pure logic is tested.** `importer`, `selectors`, `diagnostics`, `exporter`,
  and `persistence` have Vitest coverage (32 tests); CI runs build + tests on
  every push and PR.

Review state is local to the browser (`localStorage`); there is no server or
multi-user sync.
