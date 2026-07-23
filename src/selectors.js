// Pure derivations over records. No DOM, no state mutation — unit-tested.
import { SEVERITY, LABELS } from './taxonomy.js';

// The reviewer's verdict wins over the BU self-assessment when present.
export const effLabel = (r) => r.reviewLabel || r.buLabel;
export const isEmpty = (v) => !v || String(v).trim() === '';
export const allRefsEmpty = (r) => r.refs.length > 0 && r.refs.every((x) => isEmpty(x.content));
export const someRefEmpty = (r) => r.refs.filter((x) => isEmpty(x.content)).length;

// Apply the sidebar's search / label / reviewed / empty-ref filters and sort.
export function buildFiltered(records, s) {
  let list = records.slice();
  if (s.search) {
    const k = s.search.toLowerCase();
    list = list.filter((r) =>
      (r.question + r.answer + r.refs.map((x) => x.title + x.content).join(' ') + r.id).toLowerCase().includes(k));
  }
  if (s.statusFilter === 'flagged') list = list.filter((r) => r.flagged);
  else if (s.statusFilter !== 'all') list = list.filter((r) => effLabel(r) === s.statusFilter);

  if (s.reviewedFilter === 'pending') list = list.filter((r) => !r.done);
  else if (s.reviewedFilter === 'done') list = list.filter((r) => r.done);

  if (s.emptyRefOnly) list = list.filter((r) => allRefsEmpty(r));

  if (s.sort === 'pending') list.sort((a, b) => (a.done === b.done ? 0 : a.done ? 1 : -1));
  else if (s.sort === 'severity') list.sort((a, b) => (SEVERITY[effLabel(a)] ?? 9) - (SEVERITY[effLabel(b)] ?? 9));
  return list;
}

// Batch-level overview counts used by the header.
export function computeStats(records) {
  const total = records.length;
  const done = records.filter((r) => r.done).length;
  return {
    total,
    done,
    pct: total ? Math.round((done / total) * 100) : 0,
    flagged: records.filter((r) => r.flagged).length,
    emptyRef: records.filter((r) => allRefsEmpty(r)).length,
    byLabel: LABELS.map((l) => ({
      key: l.key,
      name: l.name,
      color: l.color,
      count: records.filter((r) => effLabel(r) === l.key).length,
    })),
  };
}
