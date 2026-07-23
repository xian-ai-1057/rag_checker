// Review label taxonomy — the fixed set of verdicts a reviewer assigns to a
// RAG answer. `full` is the canonical export label; `diag`/`action` drive the
// verdict card's system-diagnosis hint.
export const LABELS = [
  { key: 'correct',  name: '完全正確',   full: '1. 完全正確',            color: '#16a34a', bg: '#e7f6ec', diag: '檢索與生成均正常', action: '留存為優質對話語料' },
  { key: 'source',   name: '資料源錯誤', full: '2. 搜尋資料源錯誤',      color: '#ea7317', bg: '#fdeede', diag: '檢索端失敗（Retriever Error）', action: '人工補齊/修正知識庫來源' },
  { key: 'summary',  name: '摘要有誤',   full: '3. 產出摘要有誤（資料源正確）', color: '#caa10a', bg: '#fbf3d9', diag: '生成端失敗（Generator Error）', action: '於修正說明填寫正確摘要，供 Fine-tuning' },
  { key: 'nonsense', name: 'AI胡言亂語', full: '4. AI胡言亂語（完全不相關）', color: '#dc2626', bg: '#fbe6e6', diag: '嚴重幻覺 / 格式崩潰（Hallucination）', action: '檢查 Temperature、系統 Prompt 與模型穩定度' },
  { key: 'other',    name: '其他',       full: '5. 其他（無法歸類）',      color: '#64748b', bg: '#eef1f5', diag: '特殊案例', action: '於「資料修正說明」詳述狀況供工程研判' },
];

export const LABEL_MAP = Object.fromEntries(LABELS.map((l) => [l.key, l]));

// Lower number = more severe; drives the "依嚴重度" sort.
export const SEVERITY = { nonsense: 0, source: 1, summary: 2, other: 3, correct: 4 };
