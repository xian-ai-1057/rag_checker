"""Review label taxonomy — the fixed set of verdicts a reviewer assigns to a
RAG answer. ``full`` is the canonical export label; ``diag`` / ``action`` drive
the verdict card's system-diagnosis hint."""
from dataclasses import dataclass


@dataclass(frozen=True)
class Label:
    key: str
    name: str
    full: str
    color: str
    bg: str
    diag: str
    action: str


LABELS = [
    Label("correct", "完全正確", "1. 完全正確", "#16a34a", "#e7f6ec",
          "檢索與生成均正常", "留存為優質對話語料"),
    Label("source", "資料源錯誤", "2. 搜尋資料源錯誤", "#ea7317", "#fdeede",
          "檢索端失敗（Retriever Error）", "人工補齊/修正知識庫來源"),
    Label("summary", "摘要有誤", "3. 產出摘要有誤（資料源正確）", "#caa10a", "#fbf3d9",
          "生成端失敗（Generator Error）", "於修正說明填寫正確摘要，供 Fine-tuning"),
    Label("nonsense", "AI胡言亂語", "4. AI胡言亂語（完全不相關）", "#dc2626", "#fbe6e6",
          "嚴重幻覺 / 格式崩潰（Hallucination）", "檢查 Temperature、系統 Prompt 與模型穩定度"),
    Label("other", "其他", "5. 其他（無法歸類）", "#64748b", "#eef1f5",
          "特殊案例", "於「資料修正說明」詳述狀況供工程研判"),
]

LABEL_MAP = {label.key: label for label in LABELS}

# Lower number = more severe; drives the "依嚴重度" sort.
SEVERITY = {"nonsense": 0, "source": 1, "summary": 2, "other": 3, "correct": 4}

ACCENT = "#2f6feb"
