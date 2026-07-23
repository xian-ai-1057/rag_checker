import { describe, it, expect } from 'vitest';
import { effLabel, isEmpty, allRefsEmpty, someRefEmpty, buildFiltered, computeStats } from '../src/selectors.js';

const rec = (over) => ({
  id: 'r', question: '', answer: '', reTime: '', note: '',
  buLabel: 'correct', reviewLabel: null, flagged: false, done: false,
  refs: [{ title: 'reference 0', content: 'x' }],
  ...over,
});

const S = (over) => ({ search: '', statusFilter: 'all', reviewedFilter: 'all', emptyRefOnly: false, sort: 'default', ...over });

describe('label helpers', () => {
  it('effLabel prefers the reviewer verdict', () => {
    expect(effLabel(rec({ buLabel: 'correct', reviewLabel: 'nonsense' }))).toBe('nonsense');
    expect(effLabel(rec({ buLabel: 'source', reviewLabel: null }))).toBe('source');
  });

  it('isEmpty / allRefsEmpty / someRefEmpty', () => {
    expect(isEmpty('  ')).toBe(true);
    expect(isEmpty('a')).toBe(false);
    const empty = rec({ refs: [{ content: '' }, { content: '  ' }] });
    const partial = rec({ refs: [{ content: 'a' }, { content: '' }] });
    expect(allRefsEmpty(empty)).toBe(true);
    expect(allRefsEmpty(partial)).toBe(false);
    expect(someRefEmpty(partial)).toBe(1);
  });
});

describe('buildFiltered', () => {
  const records = [
    rec({ id: 'a', buLabel: 'correct', done: true, question: '房屋貸款' }),
    rec({ id: 'b', buLabel: 'source', done: false, flagged: true, refs: [{ content: '' }] }),
    rec({ id: 'c', buLabel: 'nonsense', done: false, question: '利率' }),
  ];

  it('filters by free-text search', () => {
    expect(buildFiltered(records, S({ search: '房屋' })).map((r) => r.id)).toEqual(['a']);
  });
  it('filters by effective label', () => {
    expect(buildFiltered(records, S({ statusFilter: 'source' })).map((r) => r.id)).toEqual(['b']);
  });
  it('filters by flagged', () => {
    expect(buildFiltered(records, S({ statusFilter: 'flagged' })).map((r) => r.id)).toEqual(['b']);
  });
  it('filters by reviewed status', () => {
    expect(buildFiltered(records, S({ reviewedFilter: 'done' })).map((r) => r.id)).toEqual(['a']);
    expect(buildFiltered(records, S({ reviewedFilter: 'pending' })).map((r) => r.id)).toEqual(['b', 'c']);
  });
  it('filters empty-reference only', () => {
    expect(buildFiltered(records, S({ emptyRefOnly: true })).map((r) => r.id)).toEqual(['b']);
  });
  it('sorts pending first and by severity', () => {
    expect(buildFiltered(records, S({ sort: 'pending' }))[0].done).toBe(false);
    // nonsense(0) < source(1) < correct(4)
    expect(buildFiltered(records, S({ sort: 'severity' })).map((r) => r.id)).toEqual(['c', 'b', 'a']);
  });
});

describe('computeStats', () => {
  it('counts totals, progress, flagged and retrieval failures', () => {
    const records = [
      rec({ buLabel: 'correct', done: true }),
      rec({ buLabel: 'correct', done: false, flagged: true }),
      rec({ buLabel: 'source', done: false, refs: [{ content: '' }] }),
    ];
    const s = computeStats(records);
    expect(s.total).toBe(3);
    expect(s.done).toBe(1);
    expect(s.pct).toBe(33);
    expect(s.flagged).toBe(1);
    expect(s.emptyRef).toBe(1);
    expect(s.byLabel.find((l) => l.key === 'correct').count).toBe(2);
    expect(s.byLabel.find((l) => l.key === 'source').count).toBe(1);
  });
});
