"""Parse an uploaded workbook (.xlsx / .csv) into records. Header matching is
loose: case-insensitive, with whitespace / underscore / parentheses stripped
and a prefix fallback, so real-world column headers line up without exact names.
"""
import csv
import io
import re

from openpyxl import load_workbook

from .models import Record, Ref


def normalize_label(raw):
    """Map a free-text self-assessment cell to a label key."""
    t = str(raw if raw is not None else "").strip()
    if not t:
        return "other"
    m = re.match(r"\s*([1-5])", t)
    if m:
        return ["correct", "source", "summary", "nonsense", "other"][int(m.group(1)) - 1]
    if re.search(r"完全正確|正確", t):
        return "correct"
    if re.search(r"資料源|檢索|來源錯", t):
        return "source"
    if re.search(r"摘要", t):
        return "summary"
    if re.search(r"胡言|亂語|幻覺|不相關", t):
        return "nonsense"
    return "other"


def _norm(k):
    return re.sub(r"[\s_（）()]", "", str(k)).lower()


def pick(row, keys):
    """Return the first cell whose header matches any alias (exact or prefix)."""
    wanted = [_norm(k) for k in keys]
    for key, value in row.items():
        nk = _norm(key)
        if any(nk == w or nk.startswith(w) for w in wanted):
            return value
    return ""


def rows_to_records(rows):
    """Convert loosely-typed spreadsheet rows into normalised records."""
    records = []
    for i, row in enumerate(rows):
        refs = []
        for n in (0, 1, 2, 3):
            content = str(
                pick(row, [f"reference {n}", f"reference{n}", f"ref {n}", f"ref{n}"]) or ""
            ).strip()
            refs.append(Ref(title=f"reference {n}", content=content))
        records.append(
            Record(
                id=str(pick(row, ["id", "編號"]) or f"ROW-{i + 1}"),
                bu_label=normalize_label(
                    pick(row, ["BU自評標記", "BU自評標記(資料修正區)", "自評標記", "滿意度"])
                ),
                question=str(pick(row, ["question", "問題", "使用者輸入"]) or ""),
                answer=str(pick(row, ["Agent Answer", "agentanswer", "answer", "回答", "解答"]) or ""),
                re_time=str(pick(row, ["Re time", "retime", "回應耗時", "相關度"]) or ""),
                note=str(pick(row, ["資料修正說明", "修正說明", "備註"]) or ""),
                refs=refs,
            )
        )
    return records


def _clean(v):
    return "" if v is None else str(v)


def _read_csv(data):
    text = data.decode("utf-8-sig", errors="replace")
    reader = csv.DictReader(io.StringIO(text))
    return [{k: _clean(v) for k, v in r.items() if k is not None} for r in reader]


def _read_xlsx(data):
    wb = load_workbook(io.BytesIO(data), read_only=True, data_only=True)
    try:
        ws = wb[wb.sheetnames[0]]
        it = ws.iter_rows(values_only=True)
        headers = next(it, None)
        if not headers:
            return []
        headers = [_clean(h) if h is not None else f"col{i}" for i, h in enumerate(headers)]
        rows = []
        for raw in it:
            row = {h: (_clean(raw[i]) if i < len(raw) else "") for i, h in enumerate(headers)}
            if any(v != "" for v in row.values()):
                rows.append(row)
        return rows
    finally:
        wb.close()


def parse_bytes(filename, data):
    """Read the first sheet of an uploaded .xlsx / .csv into records."""
    name = (filename or "").lower()
    rows = _read_csv(data) if name.endswith(".csv") else _read_xlsx(data)
    if not rows:
        raise ValueError("檔案沒有可解析的資料列")
    return rows_to_records(rows)
