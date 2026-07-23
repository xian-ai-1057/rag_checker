"""Heuristic quick-diagnosis for a single record. Returns colour-coded lines;
red (#dc2626) = likely broken, amber (#b7791f / #caa10a) = worth checking,
green (#16a34a) = nothing obvious."""
from .models import all_refs_empty, some_ref_empty, answer_display


def diagnose(r):
    out = []
    q = str(r.question or "")
    a = str(answer_display(r) or "")

    if len(q) < 5:
        out.append({"text": "問題過短，語意可能不明確", "color": "#b7791f"})
    if "?" not in q and "？" not in q and len(q) < 10:
        out.append({"text": "問題缺乏疑問標記，可能非完整問句", "color": "#b7791f"})
    if all_refs_empty(r):
        out.append({"text": "所有 reference 皆為空 — 檢索端可能完全失敗", "color": "#dc2626"})
    else:
        n = some_ref_empty(r)
        if n > 0:
            out.append({"text": f"有 {n} 個 reference 為空，建議確認資料源", "color": "#caa10a"})
    if len(a) < 12:
        out.append({"text": "AI 回答過短，可能生成異常", "color": "#b7791f"})

    if not out:
        out.append({"text": "未偵測到明顯問題", "color": "#16a34a"})
    return out


def diag_wrap_colors(diagnostics):
    """Wrapper card colours derived from the worst severity present."""
    has_red = any(d["color"] == "#dc2626" for d in diagnostics)
    has_warn = any(d["color"] in ("#b7791f", "#caa10a") for d in diagnostics)
    return {
        "bg": "#fdf4f4" if has_red else "#fdfaf0" if has_warn else "#f2faf4",
        "border": "#f3c6c6" if has_red else "#f0e2b8" if has_warn else "#cde8d6",
    }
