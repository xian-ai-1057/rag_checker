import { el } from '../dom.js';
import { LABELS } from '../taxonomy.js';

function searchBox(view) {
  const input = el('input', {
    class: 'search-input', value: view.search, placeholder: '搜尋 question / answer / reference',
    'data-fk': 'search', onInput: view.onSearch,
    style: 'width:100%; padding:9px 12px 9px 32px; border:1px solid #d7dde5; border-radius:9px; font-size:13px; background:#fff; outline:none; color:#1b2432;',
  });
  return el('div', { style: 'position:relative;' }, [
    el('span', { style: 'position:absolute; left:12px; top:50%; transform:translateY(-50%); color:#9aa4b2; font-size:14px;' }, '⌕'),
    input,
  ]);
}

function tabs(view) {
  return el('div', { style: 'display:flex; background:#eceff4; border-radius:9px; padding:3px;' }, view.reviewedTabs.map((t) =>
    el('button', {
      style: `flex:1; border:none; cursor:pointer; padding:6px 4px; border-radius:7px; font-size:12.5px; font-weight:600; background:${t.bg}; color:${t.color}; box-shadow:${t.shadow};`,
      onClick: t.onClick,
    }, t.name)
  ));
}

function selects(view) {
  const statusSelect = el('select', {
    value: view.statusFilter, onChange: view.onStatusFilter,
    style: 'flex:1; padding:7px 9px; border:1px solid #d7dde5; border-radius:8px; font-size:12.5px; background:#fff; color:#3a4453; cursor:pointer; outline:none;',
  }, [
    el('option', { value: 'all' }, '所有標記'),
    ...LABELS.map((l) => el('option', { value: l.key }, l.name)),
    el('option', { value: 'flagged' }, '🚩 已標記追蹤'),
  ]);
  statusSelect.value = view.statusFilter;

  const sortSelect = el('select', {
    value: view.sort, onChange: view.onSort,
    style: 'flex:1; padding:7px 9px; border:1px solid #d7dde5; border-radius:8px; font-size:12.5px; background:#fff; color:#3a4453; cursor:pointer; outline:none;',
  }, [
    el('option', { value: 'default' }, '預設順序'),
    el('option', { value: 'pending' }, '未審核優先'),
    el('option', { value: 'severity' }, '依嚴重度'),
  ]);
  sortSelect.value = view.sort;

  return el('div', { style: 'display:flex; gap:8px;' }, [statusSelect, sortSelect]);
}

function emptyRefToggle(view) {
  const chk = el('input', { type: 'checkbox', checked: view.emptyRefOnly, onChange: view.onEmptyRef, style: 'width:15px; height:15px; accent-color:#dc2626; cursor:pointer;' });
  return el('label', { style: 'display:flex; align-items:center; gap:8px; cursor:pointer; font-size:12.5px; color:#5a6472; user-select:none;' }, [
    chk, '僅顯示 reference 全空（檢索失敗）',
  ]);
}

function savedHint(view) {
  return el('div', { style: 'display:flex; align-items:center; gap:6px; font-size:11.5px; color:#9aa4b2;' }, [
    el('span', {}, '🖫 審核紀錄已自動儲存於本機'),
    el('button', {
      style: 'margin-left:auto; border:none; background:none; padding:0; font-size:11.5px; color:#8791a0; cursor:pointer; text-decoration:underline;',
      onClick: view.onReset,
      title: '清除此批次在本機儲存的審核紀錄',
    }, '重設本批次'),
  ]);
}

function listItem(item) {
  const badges = el('span', { style: 'margin-left:auto; display:flex; gap:5px; align-items:center;' }, [
    item.flagged ? el('span', { style: 'font-size:10px; font-weight:700; color:#c2410c; background:#ffedd5; padding:2px 6px; border-radius:5px;' }, '追蹤') : null,
    item.done ? el('span', { style: 'font-size:10px; font-weight:700; color:#15803d; background:#dcfce7; padding:2px 6px; border-radius:5px;' }, '✓ 已處理') : null,
  ]);
  const body = el('div', { style: 'flex:1; padding:10px 12px; min-width:0;' }, [
    el('div', { style: 'display:flex; align-items:center; gap:7px; margin-bottom:5px;' }, [
      el('span', { style: "font-size:11px; font-family:'IBM Plex Mono',monospace; color:#8791a0; white-space:nowrap;" }, item.id),
      badges,
    ]),
    el('div', { style: 'font-size:13.5px; font-weight:500; line-height:1.5; color:#26313f; display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden; text-wrap:pretty;' }, item.qPreview),
    el('div', { style: 'display:flex; align-items:center; gap:8px; margin-top:8px;' }, [
      el('span', { style: `display:flex; align-items:center; gap:5px; font-size:11px; font-weight:600; color:${item.dotColor}; background:${item.chipBg}; padding:3px 8px; border-radius:6px;` }, item.labelName),
      item.emptyRef ? el('span', { style: 'font-size:10.5px; color:#dc2626; font-weight:600;' }, '● 空 reference') : null,
    ]),
  ]);
  return el('div', {
    class: 'qa-row', 'data-row-id': item.id, onClick: item.onSelect,
    style: `display:flex; gap:0; margin-bottom:7px; border-radius:11px; cursor:pointer; overflow:hidden; background:${item.rowBg}; border:1px solid ${item.rowBorder};`,
  }, [
    el('div', { style: `width:4px; flex:none; background:${item.dotColor};` }),
    body,
  ]);
}

export function buildSidebar(view) {
  const controls = el('div', { style: 'padding:14px 16px; display:flex; flex-direction:column; gap:11px; border-bottom:1px solid #e6eaef;' }, [
    searchBox(view), tabs(view), selects(view), emptyRefToggle(view), savedHint(view),
  ]);

  const countBar = el('div', { style: 'padding:8px 14px 4px; display:flex; align-items:center; justify-content:space-between; flex:none;' }, [
    el('span', { style: 'font-size:12px; color:#8791a0;' }, ['共 ', el('b', { style: 'color:#3a4453;' }, view.count), ' 筆']),
    el('span', { style: 'display:flex; align-items:center; gap:10px; font-size:11.5px; color:#8791a0;' }, [
      el('span', { title: '已標記追蹤' }, ['🚩 ', el('b', { style: 'color:#c2410c;' }, view.flaggedCount)]),
      el('span', { title: 'reference 全空（檢索失敗）' }, [el('span', { style: 'color:#dc2626;' }, '● '), el('b', { style: 'color:#3a4453;' }, view.emptyRefCount)]),
    ]),
  ]);

  const list = el('div', { style: 'flex:1; overflow-y:auto; padding:6px 10px 16px;', 'data-fk-list': '1' }, view.items.map(listItem));

  return el('aside', { style: 'width:390px; flex:none; display:flex; flex-direction:column; background:#f7f9fb; border-right:1px solid #dfe3ea;' }, [controls, countBar, list]);
}
