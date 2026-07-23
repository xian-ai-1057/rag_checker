"""FastAPI application for the RAG QA Review console.

All business logic lives in Python; the browser only renders server-produced
HTML fragments and swaps them in (see static/app.js). Run with uvicorn:

    uvicorn app.main:app --host 0.0.0.0 --port 8000
"""
from pathlib import Path

from fastapi import FastAPI, File, Form, Request, UploadFile
from fastapi.responses import HTMLResponse, RedirectResponse, Response
from fastapi.staticfiles import StaticFiles
from fastapi.templating import Jinja2Templates

from . import state
from .diagnostics import diagnose, diag_wrap_colors
from .exporter import build_xlsx, derive_export_name
from .importer import parse_bytes
from .models import (
    all_refs_empty, answer_display, eff_label, is_empty, some_ref_empty,
)
from .selectors import build_filtered, compute_stats
from .taxonomy import ACCENT, LABELS, LABEL_MAP, SEVERITY

BASE_DIR = Path(__file__).resolve().parent

app = FastAPI(title="RAG QA 品質審核台")
app.mount("/static", StaticFiles(directory=BASE_DIR / "static"), name="static")

templates = Jinja2Templates(directory=BASE_DIR / "templates")
templates.env.globals.update(
    LABELS=LABELS, LABEL_MAP=LABEL_MAP, SEVERITY=SEVERITY, ACCENT=ACCENT,
    eff_label=eff_label, is_empty=is_empty, all_refs_empty=all_refs_empty,
    some_ref_empty=some_ref_empty, answer_display=answer_display,
    diagnose=diagnose, diag_wrap_colors=diag_wrap_colors,
)


def page_context(request, s):
    filtered = build_filtered(s.records, s)
    sel = state.current(s)
    has_selection = sel is not None and any(f.id == sel.id for f in filtered)
    position = 0
    if has_selection:
        position = next(i for i, f in enumerate(filtered) if f.id == sel.id) + 1
    return {
        "request": request,
        "s": s,
        "stats": compute_stats(s.records),
        "filtered": filtered,
        "sel": sel,
        "has_selection": has_selection,
        "position": position,
        "upload_label": "上傳 Excel" if s.is_sample else "更換檔案",
    }


def render_regions(request, s, names):
    """Render a set of named partials, each rooted at an element the client
    swaps in by id."""
    ctx = page_context(request, s)
    parts = []
    for name in names:
        if name == "row":
            if ctx["sel"] is not None:
                tmpl = templates.env.get_template("partials/row.html")
                parts.append(tmpl.render({**ctx, "r": ctx["sel"]}))
        else:
            parts.append(templates.env.get_template(f"partials/{name}.html").render(ctx))
    return HTMLResponse("".join(parts))


ACTION_REGIONS = ["detail", "row", "overview", "countbar"]
FILTER_REGIONS = ["list", "countbar", "detail"]


@app.get("/", response_class=HTMLResponse)
def index(request: Request):
    s = state.get_state()
    ctx = page_context(request, s)
    s.upload_error = ""  # one-shot: only shown right after a failed upload
    return templates.TemplateResponse(request, "index.html", ctx)


@app.post("/upload", response_class=HTMLResponse)
async def upload(request: Request, file: UploadFile = File(...)):
    data = await file.read()
    try:
        records = parse_bytes(file.filename, data)
        s = state.load_records(records, file.filename, is_sample=False)
    except Exception as err:  # surface a friendly parse error, keep current batch
        s = state.get_state()
        s.upload_error = f"解析失敗：{err or '檔案格式不支援'}"
    return templates.TemplateResponse(request, "index.html", page_context(request, s))


@app.get("/export")
def export():
    s = state.get_state()
    if not s.records:
        return RedirectResponse("/", status_code=303)
    data = build_xlsx(s.records)
    name = derive_export_name(s.file_name)
    from urllib.parse import quote

    return Response(
        content=data,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": f"attachment; filename*=UTF-8''{quote(name)}"},
    )


@app.post("/reset")
def reset(request: Request):
    s = state.reset_annotations()
    return render_regions(request, s, ["overview", "list", "countbar", "detail"])


@app.post("/select/{record_id}")
def select(request: Request, record_id: str):
    s = state.get_state()
    if state.find(s, record_id):
        s.selected_id = record_id
        s.editing_id = None
    return render_regions(request, s, ["detail"])


@app.post("/verdict/{key}")
def verdict(request: Request, key: str):
    s = state.get_state()
    r = state.current(s)
    if r and key in LABEL_MAP:
        r.review_label = None if r.review_label == key else key
        state.save(s)
    return render_regions(request, s, ACTION_REGIONS)


@app.post("/flag")
def flag(request: Request):
    s = state.get_state()
    r = state.current(s)
    if r:
        r.flagged = not r.flagged
        state.save(s)
    return render_regions(request, s, ACTION_REGIONS)


@app.post("/done")
def done(request: Request):
    s = state.get_state()
    r = state.current(s)
    if r:
        r.done = not r.done
        state.save(s)
    return render_regions(request, s, ACTION_REGIONS)


@app.post("/note")
def note(value: str = Form("")):
    s = state.get_state()
    r = state.current(s)
    if r:
        r.note = value
        state.save(s)
    return Response(status_code=204)


@app.post("/edit")
def edit(request: Request):
    s = state.get_state()
    r = state.current(s)
    if r:
        s.editing_id = r.id
    return render_regions(request, s, ["detail"])


@app.post("/save-answer")
def save_answer(request: Request, value: str = Form("")):
    s = state.get_state()
    r = state.current(s)
    if r:
        r.edited_answer = value
        s.editing_id = None
        state.save(s)
    return render_regions(request, s, ["detail"])


@app.post("/cancel-edit")
def cancel_edit(request: Request):
    s = state.get_state()
    s.editing_id = None
    return render_regions(request, s, ["detail"])


@app.post("/filter/search")
def filter_search(request: Request, value: str = Form("")):
    s = state.get_state()
    s.search = value
    return render_regions(request, s, FILTER_REGIONS)


@app.post("/filter/status/{key}")
def filter_status(request: Request, key: str):
    s = state.get_state()
    s.status_filter = key
    return render_regions(request, s, FILTER_REGIONS)


@app.post("/filter/sort/{key}")
def filter_sort(request: Request, key: str):
    s = state.get_state()
    s.sort = key
    return render_regions(request, s, FILTER_REGIONS)


@app.post("/filter/reviewed/{key}")
def filter_reviewed(request: Request, key: str):
    s = state.get_state()
    s.reviewed_filter = key
    return render_regions(request, s, FILTER_REGIONS)


@app.post("/filter/empty_ref")
def filter_empty_ref(request: Request, value: str = Form("false")):
    s = state.get_state()
    s.empty_ref_only = value in ("true", "on", "1")
    return render_regions(request, s, FILTER_REGIONS)
