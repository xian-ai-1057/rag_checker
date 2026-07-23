import { el, NBSP } from '../dom.js';
import { ACCENT } from '../viewModel.js';

function detailHeader(view) {
  const sel = view.sel;
  const idRow = el('div', { style: 'display:flex; align-items:center; gap:12px; margin-bottom:8px; flex-wrap:wrap;' }, [
    el('span', { style: "font-size:13px; font-family:'IBM Plex Mono',monospace; color:#5a6472; background:#eceff4; padding:4px 10px; border-radius:7px;" }, sel.id),
    el('span', { style: 'font-size:12.5px; color:#8791a0;' }, ['回應耗時' + NBSP + ' ', el('b', { style: "color:#5a6472; font-weight:600; font-family:'IBM Plex Mono',monospace;" }, sel.reTime)]),
    el('span', { style: 'font-size:12.5px; color:#8791a0;' }, '·' + NBSP + ' 第 ' + sel.position + ' 筆'),
  ]);

  const evalRow = el('div', { style: 'display:flex; align-items:center; gap:10px; flex-wrap:wrap;' }, [
    el('span', { style: 'font-size:12px; color:#8791a0;' }, 'BU 自評'),
    el('span', { style: `display:flex; align-items:center; gap:6px; font-size:13px; font-weight:600; color:${sel.buColor}; background:${sel.buBg}; padding:5px 11px; border-radius:8px;` }, [
      el('span', { style: `width:8px; height:8px; border-radius:50%; background:${sel.buColor};` }), sel.buName,
    ]),
    sel.reviewLabel ? el('span', { style: 'font-size:12px; color:#c9ced6;' }, '→') : null,
    sel.reviewLabel ? el('span', { style: 'font-size:12px; color:#8791a0;' }, '審核判定') : null,
    sel.reviewLabel ? el('span', { style: `display:flex; align-items:center; gap:6px; font-size:13px; font-weight:700; color:${sel.reviewColor}; background:${sel.reviewBg}; padding:5px 11px; border-radius:8px;` }, [
      el('span', { style: `width:8px; height:8px; border-radius:50%; background:${sel.reviewColor};` }), sel.reviewName,
    ]) : null,
  ]);

  const flagBtn = el('button', {
    style: `display:flex; align-items:center; gap:6px; padding:9px 14px; border-radius:9px; font-size:13px; font-weight:600; cursor:pointer; border:1px solid ${sel.flagBorder}; background:${sel.flagBg}; color:${sel.flagColor};`,
    onClick: view.onToggleFlag,
  }, '🚩 ' + sel.flagText);
  const doneBtn = el('button', {
    style: `display:flex; align-items:center; gap:6px; padding:9px 16px; border-radius:9px; font-size:13px; font-weight:700; cursor:pointer; border:none; background:${sel.doneBg}; color:${sel.doneColor};`,
    onClick: view.onToggleDone,
  }, sel.doneText);

  return el('div', { style: 'display:flex; align-items:flex-start; gap:16px; margin-bottom:22px;' }, [
    el('div', { style: 'flex:1; min-width:0;' }, [idRow, evalRow]),
    el('div', { style: 'display:flex; gap:9px; flex:none;' }, [flagBtn, doneBtn]),
  ]);
}

function cardHead(badge, badgeStyle, title, extra, mb) {
  return el('div', { style: `display:flex; align-items:center; gap:8px; margin-bottom:${mb || '11px'};` }, [
    el('span', { style: badgeStyle }, badge),
    el('span', { style: 'font-size:13px; font-weight:700; color:#3a4453; letter-spacing:0.3px;' }, title),
    ...(extra || []),
  ]);
}

const card = (children) => el('div', { style: 'background:#fff; border:1px solid #e4e8ee; border-radius:14px; padding:20px 22px; margin-bottom:16px;' }, children);

function questionCard(view) {
  return card([
    cardHead('問', 'width:26px; height:26px; border-radius:7px; background:#eef3fe; color:#2f6feb; display:flex; align-items:center; justify-content:center; font-size:14px; font-weight:700;', '使用者問題 · Question'),
    el('div', { style: 'font-size:16px; line-height:1.7; color:#1b2432; text-wrap:pretty;' }, view.sel.question),
  ]);
}

function answerCard(view) {
  const extra = [];
  if (view.sel.edited) extra.push(el('span', { style: 'font-size:11px; font-weight:700; color:#2f6feb; background:#eef3fe; padding:2px 8px; border-radius:6px;' }, '已修正'));
  const editWrap = el('span', { style: 'margin-left:auto;' });
  if (view.notEditing) {
    editWrap.appendChild(el('button', {
      class: 'edit-btn',
      style: 'display:flex; align-items:center; gap:6px; padding:6px 12px; border-radius:8px; font-size:12.5px; font-weight:600; cursor:pointer; border:1px solid #d7dde5; background:#fff; color:#3a4453;',
      onClick: view.onStartEdit,
    }, '✎ 編輯修正'));
  }
  extra.push(editWrap);

  const head = cardHead('AI', 'width:26px; height:26px; border-radius:7px; background:#e9f7ef; color:#16a34a; display:flex; align-items:center; justify-content:center; font-size:14px; font-weight:700;', 'AI 回答 · Agent Answer', extra);

  let body;
  if (view.editing) {
    const ta = el('textarea', {
      value: view.answerDraft, class: 'answer-ta', 'data-fk': 'answer', onInput: view.onAnswerInput,
      style: 'width:100%; min-height:150px; padding:13px 15px; border:1px solid #2f6feb; border-radius:10px; font-size:15px; line-height:1.7; color:#1b2432; outline:none; resize:vertical; box-shadow:0 0 0 3px rgba(47,111,235,0.12);',
    });
    ta.value = view.answerDraft;
    body = el('div', {}, [
      ta,
      el('div', { style: 'display:flex; gap:9px; margin-top:11px; justify-content:flex-end;' }, [
        el('button', { style: 'padding:8px 16px; border-radius:8px; font-size:13px; font-weight:600; cursor:pointer; border:1px solid #d7dde5; background:#fff; color:#5a6472;', onClick: view.onCancelEdit }, '取消'),
        el('button', { style: `padding:8px 18px; border-radius:8px; font-size:13px; font-weight:700; cursor:pointer; border:none; background:${ACCENT}; color:#fff;`, onClick: view.onSaveAnswer }, '儲存修正'),
      ]),
    ]);
  } else {
    body = el('div', { style: 'font-size:15px; line-height:1.75; color:#26313f; white-space:pre-wrap; text-wrap:pretty;' }, view.sel.answerDisplay);
  }
  return card([head, body]);
}

function refsCard(view) {
  const head = cardHead('源', 'width:26px; height:26px; border-radius:7px; background:#fbf3e0; color:#b7791f; display:flex; align-items:center; justify-content:center; font-size:14px; font-weight:700;', '參考資料來源 · References', [el('span', { style: 'font-size:12px; color:#8791a0;' }, view.sel.refSummary)], '14px');

  const rows = el('div', { style: 'display:flex; flex-direction:column; gap:10px;' }, view.refs.map((r) => {
    const header = el('div', { style: 'display:flex; align-items:center; gap:9px; padding:11px 14px; cursor:pointer;', onClick: r.onToggle }, [
      el('span', { style: `font-size:11px; color:#9aa4b2; transform:${r.caret}; transition:transform .15s;` }, '▶'),
      el('span', { style: `font-size:13.5px; font-weight:600; color:${r.titleColor};` }, r.title),
      r.empty ? el('span', { style: 'font-size:11px; font-weight:700; color:#dc2626; background:#fbe6e6; padding:2px 8px; border-radius:5px;' }, '空白') : null,
      el('span', { style: "margin-left:auto; font-size:11px; color:#aab2bd; font-family:'IBM Plex Mono',monospace;" }, r.meta),
    ]);
    const children = [header];
    if (r.open) {
      const inner = r.empty
        ? el('div', { style: 'font-size:13px; color:#c2410c; background:#fff7ed; border:1px dashed #fdba74; border-radius:8px; padding:12px 14px;' }, '⚠ 此來源欄位為空 — 檢索端未回傳內容')
        : el('div', { style: 'font-size:13.5px; line-height:1.7; color:#3a4453; white-space:pre-wrap; background:#f7f9fb; border-radius:8px; padding:13px 15px; text-wrap:pretty;' }, r.content);
      children.push(el('div', { style: 'padding:0 14px 14px;' }, [inner]));
    }
    return el('div', { style: `border:1px solid ${r.border}; border-radius:11px; overflow:hidden; background:${r.headBg};` }, children);
  }));

  return card([head, rows]);
}

function diagCard(view) {
  const rows = el('div', { style: 'display:flex; flex-direction:column; gap:7px;' }, view.diagnostics.map((d) =>
    el('div', { style: `display:flex; align-items:flex-start; gap:9px; font-size:13.5px; line-height:1.55; color:${d.color};` }, [
      el('span', { style: `width:7px; height:7px; border-radius:50%; background:${d.color}; margin-top:6px; flex:none;` }),
      el('span', {}, d.text),
    ])
  ));
  return el('div', { style: `background:${view.diagWrapBg}; border:1px solid ${view.diagWrapBorder}; border-radius:14px; padding:16px 20px; margin-bottom:16px;` }, [
    el('div', { style: 'display:flex; align-items:center; gap:8px; margin-bottom:10px;' }, [
      el('span', { style: 'font-size:13px; font-weight:700; color:#3a4453; letter-spacing:0.3px;' }, '🩺 快速診斷'),
    ]),
    rows,
  ]);
}

function verdictCard(view) {
  const sel = view.sel;
  const options = el('div', { style: 'display:flex; flex-wrap:wrap; gap:9px; margin-bottom:20px;' }, view.labelOptions.map((o) =>
    el('button', {
      style: `display:flex; align-items:center; gap:7px; padding:9px 15px; border-radius:9px; font-size:13px; font-weight:600; cursor:pointer; border:1.5px solid ${o.border}; background:${o.bg}; color:${o.color};`,
      onClick: o.onClick,
    }, [el('span', { style: `width:9px; height:9px; border-radius:50%; background:${o.dot};` }), o.name])
  ));

  const summary = el('div', { style: 'display:flex; gap:12px; padding:12px 14px; border-radius:10px; background:#f7f9fb; border:1px solid #eaeef3; margin-bottom:18px;' }, [
    el('span', { style: `width:3px; border-radius:2px; background:${sel.effColor}; flex:none;` }),
    el('div', { style: 'line-height:1.5;' }, [
      el('div', { style: 'font-size:12.5px; color:#5a6472;' }, [el('b', { style: `color:${sel.effColor}; font-weight:700;` }, sel.effFull), NBSP + '→' + NBSP + '系統診斷：' + sel.diagType]),
      el('div', { style: 'font-size:12.5px; color:#8791a0; margin-top:3px;' }, '建議優化：' + sel.diagAction),
    ]),
  ]);

  const note = el('textarea', {
    value: sel.note, class: 'note-ta', 'data-fk': 'note', onInput: view.onNoteInput,
    placeholder: '紀錄問題原因、修正方式或後續追蹤事項…',
    style: 'width:100%; min-height:88px; padding:12px 14px; border:1px solid #d7dde5; border-radius:10px; font-size:14px; line-height:1.65; color:#1b2432; outline:none; resize:vertical;',
  });
  note.value = sel.note;

  return el('div', { style: 'background:#fff; border:1px solid #e4e8ee; border-radius:14px; padding:20px 22px;' }, [
    el('div', { style: 'font-size:13px; font-weight:700; color:#3a4453; letter-spacing:0.3px; margin-bottom:13px;' }, '審核判定與備註'),
    el('div', { style: 'font-size:12px; color:#8791a0; margin-bottom:9px;' }, '一鍵設定標記'),
    options,
    summary,
    el('div', { style: 'font-size:12px; color:#8791a0; margin-bottom:8px;' }, '資料修正說明 / 審核備註'),
    note,
  ]);
}

export function buildMain(view) {
  let content;
  if (view.hasSelection) {
    const children = [detailHeader(view), questionCard(view), answerCard(view), refsCard(view), diagCard(view), verdictCard(view)];
    content = el('div', { style: 'max-width:920px; margin:0 auto; padding:26px 34px 60px;' }, children);
  } else {
    content = el('div', { style: 'height:100%; display:flex; align-items:center; justify-content:center; color:#9aa4b2; font-size:14px;' }, '沒有符合條件的紀錄');
  }
  return el('main', { style: 'flex:1; overflow-y:auto; min-width:0;' }, [content]);
}
