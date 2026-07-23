"""Export the reviewed batch back to a spreadsheet, round-tripping the original
columns plus the review outcome (verdict, flag, done, note, edited answer)."""
import datetime
import io
import re

from openpyxl import Workbook

from .taxonomy import LABEL_MAP
from .models import eff_label

COLUMNS = [
    "id", "question", "Agent Answer", "修正後回答", "BU自評標記", "審核判定",
    "最終標記", "Re time", "追蹤", "已處理", "資料修正說明",
    "reference 0", "reference 1", "reference 2", "reference 3",
]


def records_to_rows(records):
    """Pure: records -> flat rows keyed by the export column names."""
    rows = []
    for r in records:
        eff = LABEL_MAP.get(eff_label(r))
        review = LABEL_MAP.get(r.review_label) if r.review_label else None
        bu = LABEL_MAP.get(r.bu_label)
        row = {
            "id": r.id,
            "question": r.question,
            "Agent Answer": r.answer,
            "修正後回答": r.edited_answer or "",
            "BU自評標記": bu.full if bu else "",
            "審核判定": review.full if review else "",
            "最終標記": eff.full if eff else "",
            "Re time": r.re_time,
            "追蹤": "Y" if r.flagged else "",
            "已處理": "Y" if r.done else "",
            "資料修正說明": r.note or "",
        }
        for i, x in enumerate(r.refs[:4]):
            row[f"reference {i}"] = x.content or ""
        rows.append(row)
    return rows


def derive_export_name(file_name):
    """Derive a sensible download name from the source file name."""
    base = re.sub(r"（範例）", "", str(file_name or "qa-review"))
    base = re.sub(r"\.(xlsx|xls|csv)", "", base, flags=re.IGNORECASE).strip() or "qa-review"
    stamp = datetime.date.today().strftime("%Y%m%d")
    return f"{base}_審核結果_{stamp}.xlsx"


def build_xlsx(records):
    """Build the workbook and return its bytes."""
    wb = Workbook()
    ws = wb.active
    ws.title = "QA Review"
    ws.append(COLUMNS)
    for row in records_to_rows(records):
        ws.append([row.get(col, "") for col in COLUMNS])
    buf = io.BytesIO()
    wb.save(buf)
    return buf.getvalue()
