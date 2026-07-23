// Pure state -> view mapping (ports the design's renderVals). Produces the flat
// object the DOM components render, wiring in action handlers.
import { LABELS, LABEL_MAP } from './taxonomy.js';
import { effLabel, isEmpty, allRefsEmpty, someRefEmpty, buildFiltered, computeStats } from './selectors.js';
import { diagnose, diagWrapColors } from './diagnostics.js';

export const ACCENT = '#2f6feb';

export function computeView(s, A) {
  const filtered = buildFiltered(s.records, s);
  const stats = computeStats(s.records);

  const items = filtered.map((r) => {
    const L = LABEL_MAP[effLabel(r)];
    const isSel = r.id === s.selectedId;
    return {
      id: r.id,
      qPreview: r.question,
      dotColor: L.color,
      chipBg: L.bg,
      labelName: r.reviewLabel ? L.name + '（審核）' : L.name,
      flagged: r.flagged,
      done: r.done,
      emptyRef: allRefsEmpty(r),
      rowBg: isSel ? '#eaf1fe' : '#ffffff',
      rowBorder: isSel ? ACCENT : '#e6eaef',
      onSelect: () => A.selectRecord(r.id),
    };
  });

  const reviewedTabs = [
    { key: 'all', name: '全部' },
    { key: 'pending', name: '待處理' },
    { key: 'done', name: '已處理' },
  ].map((t) => {
    const on = s.reviewedFilter === t.key;
    return {
      name: t.name,
      onClick: () => A.setReviewedFilter(t.key),
      bg: on ? '#fff' : 'transparent',
      color: on ? ACCENT : '#6b7684',
      shadow: on ? '0 1px 3px rgba(20,30,50,0.12)' : 'none',
    };
  });

  const r = A.cur();
  const hasSelection = !!(r && filtered.some((f) => f.id === r.id));

  const view = {
    fileName: s.fileName,
    accent: ACCENT,
    uploadLabel: s.isSample ? '上傳 Excel' : '更換檔案',
    isSample: s.isSample,
    uploadError: s.uploadError,
    canExport: s.records.length > 0,
    showHelp: s.showHelp,

    pct: stats.pct,
    doneLabel: `${stats.done} / ${stats.total} 筆`,
    ringStyle: `conic-gradient(${ACCENT} ${stats.pct}%, #e6eaef ${stats.pct}%)`,
    labelStats: stats.byLabel,
    flaggedCount: stats.flagged,
    emptyRefCount: stats.emptyRef,

    labelDefs: LABELS,
    reviewedTabs,
    items,
    count: filtered.length,
    search: s.search,
    statusFilter: s.statusFilter,
    sort: s.sort,
    emptyRefOnly: s.emptyRefOnly,

    hasSelection,
    noSelection: !hasSelection,

    // handlers
    onUpload: A.onUpload,
    onExport: A.exportResults,
    onReset: A.resetAnnotations,
    onToggleHelp: A.toggleHelp,
    onCloseHelp: A.closeHelp,
    onSearch: A.onSearch,
    onStatusFilter: A.onStatusFilter,
    onSort: A.onSort,
    onEmptyRef: A.onEmptyRef,
  };

  if (hasSelection) {
    const L = LABEL_MAP[r.buLabel];
    const RL = r.reviewLabel ? LABEL_MAP[r.reviewLabel] : null;
    const EFF = LABEL_MAP[effLabel(r)];
    const pos = filtered.findIndex((f) => f.id === r.id) + 1;
    const emptyN = someRefEmpty(r);

    view.sel = {
      id: r.id,
      reTime: r.reTime,
      position: pos,
      buName: L.name, buColor: L.color, buBg: L.bg,
      reviewLabel: !!RL,
      reviewName: RL ? RL.name : '', reviewColor: RL ? RL.color : '#000', reviewBg: RL ? RL.bg : '#fff',
      question: r.question,
      answerDisplay: r.editedAnswer ?? r.answer,
      edited: r.editedAnswer != null,
      note: r.note,
      refSummary: r.refs.length === 0 ? '無來源' : emptyN ? `${r.refs.length} 筆，${emptyN} 筆空白` : `${r.refs.length} 筆來源`,
      flagText: r.flagged ? '取消追蹤' : '標記追蹤',
      flagBg: r.flagged ? '#ffedd5' : '#fff', flagColor: r.flagged ? '#c2410c' : '#5a6472', flagBorder: r.flagged ? '#fdba74' : '#d7dde5',
      doneText: r.done ? '✓ 已完成審核' : '標記為已處理',
      doneBg: r.done ? '#dcfce7' : ACCENT, doneColor: r.done ? '#15803d' : '#fff',
      effFull: EFF.full, effColor: EFF.color, diagType: EFF.diag, diagAction: EFF.action,
    };

    view.refs = r.refs.map((x, i) => {
      const key = r.id + '-' + i;
      const open = s.expanded[key] ?? true;
      const empty = isEmpty(x.content);
      return {
        title: x.title, content: x.content, empty, hasContent: !empty,
        open, caret: open ? 'rotate(90deg)' : 'rotate(0deg)',
        meta: `#${i + 1}`,
        border: empty ? '#f3c6c6' : '#e6eaef',
        headBg: empty ? '#fdf4f4' : '#fbfcfd',
        titleColor: empty ? '#b91c1c' : '#26313f',
        onToggle: () => A.toggleRefKey(key),
      };
    });

    view.diagnostics = diagnose(r);
    const wrap = diagWrapColors(view.diagnostics);
    view.diagWrapBg = wrap.bg;
    view.diagWrapBorder = wrap.border;

    view.editing = s.editingId === r.id;
    view.notEditing = s.editingId !== r.id;
    view.answerDraft = s.answerDraft;

    view.labelOptions = LABELS.map((l) => {
      const on = r.reviewLabel === l.key;
      return {
        name: l.name, dot: l.color, onClick: () => A.setReviewLabel(l.key),
        border: on ? l.color : '#e2e6ec', bg: on ? l.bg : '#fff', color: on ? l.color : '#5a6472',
      };
    });

    view.onToggleFlag = A.toggleFlag;
    view.onToggleDone = A.toggleDone;
    view.onStartEdit = A.startEdit;
    view.onAnswerInput = A.onAnswerInput;
    view.onSaveAnswer = A.saveAnswer;
    view.onCancelEdit = A.cancelEdit;
    view.onNoteInput = A.onNoteInput;
  }

  return view;
}
