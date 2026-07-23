import { describe, it, expect } from 'vitest';
import { normalizeLabel, pick, rowsToRecords } from '../src/importer.js';

describe('normalizeLabel', () => {
  it('maps a leading digit 1-5 to the matching label key', () => {
    expect(normalizeLabel('1. 完全正確')).toBe('correct');
    expect(normalizeLabel('2 搜尋資料源錯誤')).toBe('source');
    expect(normalizeLabel('3')).toBe('summary');
    expect(normalizeLabel('4. AI胡言亂語')).toBe('nonsense');
    expect(normalizeLabel('5')).toBe('other');
  });

  it('falls back to keyword matching', () => {
    expect(normalizeLabel('完全正確')).toBe('correct');
    expect(normalizeLabel('檢索失敗')).toBe('source');
    expect(normalizeLabel('摘要不完整')).toBe('summary');
    expect(normalizeLabel('胡言亂語')).toBe('nonsense');
  });

  it('treats empty / unknown as other', () => {
    expect(normalizeLabel('')).toBe('other');
    expect(normalizeLabel(null)).toBe('other');
    expect(normalizeLabel('隨便')).toBe('other');
  });
});

describe('pick', () => {
  it('matches headers case-insensitively, ignoring spaces/underscores/parens', () => {
    const row = { 'Agent Answer': 'A', ' Re_Time ': '2s', '問題（原文）': 'Q' };
    expect(pick(row, ['agentanswer'])).toBe('A');
    expect(pick(row, ['Re time'])).toBe('2s');
    expect(pick(row, ['問題'])).toBe('Q'); // prefix match
  });

  it('returns empty string when nothing matches', () => {
    expect(pick({ foo: 'bar' }, ['question'])).toBe('');
  });
});

describe('rowsToRecords', () => {
  it('extracts fields, four references, and defaults review state', () => {
    const rows = [
      {
        id: 'X-1', question: 'Q1', 'Agent Answer': 'A1', 'Re time': '1.5s',
        'BU自評標記': '2. 搜尋資料源錯誤', '資料修正說明': 'note',
        'reference 0': 'r0', 'reference 1': '', 'reference 2': 'r2', 'reference 3': '',
      },
    ];
    const [rec] = rowsToRecords(rows);
    expect(rec.id).toBe('X-1');
    expect(rec.question).toBe('Q1');
    expect(rec.answer).toBe('A1');
    expect(rec.reTime).toBe('1.5s');
    expect(rec.buLabel).toBe('source');
    expect(rec.note).toBe('note');
    expect(rec.refs).toHaveLength(4);
    expect(rec.refs.map((r) => r.content)).toEqual(['r0', '', 'r2', '']);
    expect(rec).toMatchObject({ flagged: false, editedAnswer: null, reviewLabel: null, done: false });
  });

  it('assigns ROW-n ids when id column is absent', () => {
    const recs = rowsToRecords([{ question: 'a' }, { question: 'b' }]);
    expect(recs.map((r) => r.id)).toEqual(['ROW-1', 'ROW-2']);
  });
});
