import { describe, it, expect } from 'vitest';
import * as XLSX from 'xlsx';
import { recordsToRows, deriveExportName, buildWorkbook } from '../src/exporter.js';

const rec = (over) => ({
  id: 'r1', question: 'Q', answer: 'A', editedAnswer: null, reTime: '2s', note: 'n',
  buLabel: 'source', reviewLabel: null, flagged: false, done: false,
  refs: [{ content: 'r0' }, { content: '' }], ...over,
});

describe('recordsToRows', () => {
  it('maps review outcome, flags, note and references to columns', () => {
    const [row] = recordsToRows([
      rec({ reviewLabel: 'correct', editedAnswer: 'fixed', flagged: true, done: true }),
    ]);
    expect(row.id).toBe('r1');
    expect(row['Agent Answer']).toBe('A');
    expect(row['修正後回答']).toBe('fixed');
    expect(row['BU自評標記']).toBe('2. 搜尋資料源錯誤');
    expect(row['審核判定']).toBe('1. 完全正確');
    expect(row['最終標記']).toBe('1. 完全正確'); // reviewer verdict wins
    expect(row['追蹤']).toBe('Y');
    expect(row['已處理']).toBe('Y');
    expect(row['reference 0']).toBe('r0');
    expect(row['reference 1']).toBe('');
  });

  it('uses the BU label as the final label when there is no verdict', () => {
    const [row] = recordsToRows([rec()]);
    expect(row['審核判定']).toBe('');
    expect(row['最終標記']).toBe('2. 搜尋資料源錯誤');
    expect(row['修正後回答']).toBe('');
  });
});

describe('deriveExportName', () => {
  it('strips the sample marker and extension and appends a date', () => {
    const name = deriveExportName('法產測試跑批（範例）.xlsx');
    expect(name).toMatch(/^法產測試跑批_審核結果_\d{8}\.xlsx$/);
  });
  it('falls back to a default base', () => {
    expect(deriveExportName('')).toMatch(/^qa-review_審核結果_\d{8}\.xlsx$/);
  });
});

describe('buildWorkbook round-trip', () => {
  it('produces a readable sheet with the review columns', () => {
    const wb = buildWorkbook([rec({ reviewLabel: 'nonsense', done: true })]);
    const buf = XLSX.write(wb, { type: 'array', bookType: 'xlsx' });
    const back = XLSX.read(buf, { type: 'array' });
    const rows = XLSX.utils.sheet_to_json(back.Sheets[back.SheetNames[0]], { defval: '' });
    expect(rows).toHaveLength(1);
    expect(rows[0]['最終標記']).toBe('4. AI胡言亂語（完全不相關）');
    expect(rows[0]['已處理']).toBe('Y');
  });
});
