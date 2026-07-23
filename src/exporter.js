// Export the reviewed batch back to a spreadsheet, round-tripping the original
// columns plus the review outcome (verdict, flag, done, note, edited answer).
import * as XLSX from 'xlsx';
import { LABEL_MAP } from './taxonomy.js';
import { effLabel } from './selectors.js';

// Pure: records -> flat rows. Unit-tested.
export function recordsToRows(records) {
  return records.map((r) => {
    const eff = LABEL_MAP[effLabel(r)];
    const review = r.reviewLabel ? LABEL_MAP[r.reviewLabel] : null;
    const row = {
      id: r.id,
      question: r.question,
      'Agent Answer': r.answer,
      '修正後回答': r.editedAnswer ?? '',
      'BU自評標記': LABEL_MAP[r.buLabel]?.full ?? '',
      '審核判定': review ? review.full : '',
      '最終標記': eff?.full ?? '',
      'Re time': r.reTime,
      追蹤: r.flagged ? 'Y' : '',
      已處理: r.done ? 'Y' : '',
      資料修正說明: r.note ?? '',
    };
    (r.refs || []).slice(0, 4).forEach((x, i) => { row['reference ' + i] = x.content ?? ''; });
    return row;
  });
}

// Derive a sensible download name from the source file name.
export function deriveExportName(fileName) {
  const base = String(fileName || 'qa-review')
    .replace(/（範例）/g, '')
    .replace(/\.(xlsx|xls|csv)/i, '')
    .trim() || 'qa-review';
  const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  return `${base}_審核結果_${stamp}.xlsx`;
}

export function buildWorkbook(records) {
  const ws = XLSX.utils.json_to_sheet(recordsToRows(records));
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'QA Review');
  return wb;
}

// Browser side effect: trigger a download with an explicit filename. We build
// the blob and anchor ourselves (rather than XLSX.writeFile) so the download
// name is guaranteed, regardless of the browser's default handling.
export function exportRecords(records, fileName) {
  const data = XLSX.write(buildWorkbook(records), { bookType: 'xlsx', type: 'array' });
  const blob = new Blob([data], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = deriveExportName(fileName);
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}
