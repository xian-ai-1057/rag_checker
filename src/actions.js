// All user actions, bound to a store. Kept separate from rendering so the view
// model can reference handlers without knowing how state changes.
import { parseArrayBuffer } from './importer.js';
import { exportRecords } from './exporter.js';
import { buildFiltered } from './selectors.js';

export function createActions(store) {
  const get = () => store.getState();
  const cur = () => {
    const s = get();
    return s.records.find((r) => r.id === s.selectedId);
  };
  const update = (id, patch) =>
    store.setState((s) => ({ records: s.records.map((r) => (r.id === id ? { ...r, ...patch } : r)) }));

  function handleUpload(e) {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const records = parseArrayBuffer(ev.target.result);
        store.loadRecords(records, file.name, false);
      } catch (err) {
        store.setState({ uploadError: '解析失敗：' + (err && err.message ? err.message : '檔案格式不支援') });
      }
    };
    reader.onerror = () => store.setState({ uploadError: '讀取檔案時發生錯誤' });
    reader.readAsArrayBuffer(file);
    e.target.value = '';
  }

  return {
    cur,
    selectRecord: (id) => store.setState({ selectedId: id, editingId: null }),
    onSearch: (e) => store.setState({ search: e.target.value }),
    onStatusFilter: (e) => store.setState({ statusFilter: e.target.value }),
    onSort: (e) => store.setState({ sort: e.target.value }),
    onEmptyRef: (e) => store.setState({ emptyRefOnly: e.target.checked }),
    setReviewedFilter: (v) => store.setState({ reviewedFilter: v }),

    setReviewLabel: (key) => {
      const r = cur();
      if (r) update(r.id, { reviewLabel: r.reviewLabel === key ? null : key });
    },
    toggleFlag: () => {
      const r = cur();
      if (r) update(r.id, { flagged: !r.flagged });
    },
    toggleDone: () => {
      const r = cur();
      if (r) update(r.id, { done: !r.done });
    },
    onNoteInput: (e) => {
      const r = cur();
      if (r) update(r.id, { note: e.target.value });
    },

    startEdit: () => {
      const r = cur();
      if (r) store.setState({ editingId: r.id, answerDraft: r.editedAnswer ?? r.answer });
    },
    onAnswerInput: (e) => store.setState({ answerDraft: e.target.value }),
    saveAnswer: () => {
      const r = cur();
      if (r) {
        update(r.id, { editedAnswer: get().answerDraft });
        store.setState({ editingId: null });
      }
    },
    cancelEdit: () => store.setState({ editingId: null }),
    toggleRefKey: (k) => store.setState((s) => ({ expanded: { ...s.expanded, [k]: !(s.expanded[k] ?? true) } })),

    onUpload: handleUpload,
    exportResults: () => {
      const s = get();
      if (s.records.length) exportRecords(s.records, s.fileName);
    },
    resetAnnotations: () => {
      if (typeof confirm === 'function' && !confirm('清除此批次在本機儲存的審核紀錄，並還原為原始狀態？')) return;
      store.resetAnnotations();
    },

    toggleHelp: () => store.setState((s) => ({ showHelp: !s.showHelp })),
    closeHelp: () => store.setState({ showHelp: false }),

    // Keyboard navigation: move selection through the currently filtered list.
    moveSelection: (delta) => {
      const s = get();
      const filtered = buildFiltered(s.records, s);
      if (!filtered.length) return;
      const idx = filtered.findIndex((r) => r.id === s.selectedId);
      const next = idx < 0 ? 0 : Math.min(filtered.length - 1, Math.max(0, idx + delta));
      store.setState({ selectedId: filtered[next].id, editingId: null });
    },
  };
}
