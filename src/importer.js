// Parse an uploaded workbook into records. Header matching is loose:
// case-insensitive, with whitespace / underscore / parentheses stripped and a
// prefix fallback, so real-world column headers line up without exact names.
import * as XLSX from 'xlsx';

// Map a free-text self-assessment cell to a label key.
export function normalizeLabel(raw) {
  const t = String(raw ?? '').trim();
  if (!t) return 'other';
  const m = t.match(/^\s*([1-5])/);
  if (m) return ['correct', 'source', 'summary', 'nonsense', 'other'][+m[1] - 1];
  if (/完全正確|正確/.test(t)) return 'correct';
  if (/資料源|檢索|來源錯/.test(t)) return 'source';
  if (/摘要/.test(t)) return 'summary';
  if (/胡言|亂語|幻覺|不相關/.test(t)) return 'nonsense';
  return 'other';
}

const norm = (k) => String(k).toLowerCase().replace(/[\s_（）()]/g, '');

// Return the first cell whose header matches any alias (exact or prefix).
export function pick(row, keys) {
  const wanted = keys.map(norm);
  for (const key of Object.keys(row)) {
    const nk = norm(key);
    if (wanted.some((w) => nk === w || nk.startsWith(w))) return row[key];
  }
  return '';
}

// Convert loosely-typed spreadsheet rows into normalised records.
export function rowsToRecords(rows) {
  return rows.map((row, i) => {
    const refs = [0, 1, 2, 3].map((n) => {
      const c = String(pick(row, ['reference ' + n, 'reference' + n, 'ref ' + n, 'ref' + n]) ?? '').trim();
      return { title: 'reference ' + n, content: c };
    });
    return {
      id: String(pick(row, ['id', '編號']) || 'ROW-' + (i + 1)),
      buLabel: normalizeLabel(pick(row, ['BU自評標記', 'BU自評標記(資料修正區)', '自評標記', '滿意度'])),
      question: String(pick(row, ['question', '問題', '使用者輸入']) ?? ''),
      answer: String(pick(row, ['Agent Answer', 'agentanswer', 'answer', '回答', '解答']) ?? ''),
      reTime: String(pick(row, ['Re time', 'retime', '回應耗時', '相關度']) ?? ''),
      note: String(pick(row, ['資料修正說明', '修正說明', '備註']) ?? ''),
      refs,
      flagged: false, editedAnswer: null, reviewLabel: null, done: false,
    };
  });
}

// Read the first sheet of an .xlsx/.xls/.csv ArrayBuffer into records.
export function parseArrayBuffer(arrayBuffer) {
  const wb = XLSX.read(new Uint8Array(arrayBuffer), { type: 'array' });
  const ws = wb.Sheets[wb.SheetNames[0]];
  const rows = XLSX.utils.sheet_to_json(ws, { defval: '' });
  if (!rows.length) throw new Error('檔案沒有可解析的資料列');
  return rowsToRecords(rows);
}
