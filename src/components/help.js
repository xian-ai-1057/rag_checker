import { el } from '../dom.js';

const SHORTCUTS = [
  { keys: ['J', '↓'], desc: '選取下一筆' },
  { keys: ['K', '↑'], desc: '選取上一筆' },
  { keys: ['1', '–', '5'], desc: '設定 / 取消審核標記' },
  { keys: ['F'], desc: '切換「追蹤」' },
  { keys: ['D'], desc: '切換「已處理」' },
  { keys: ['E'], desc: '編輯 AI 回答' },
  { keys: ['/'], desc: '聚焦搜尋框' },
  { keys: ['?'], desc: '開啟 / 關閉本說明' },
  { keys: ['Esc'], desc: '取消編輯 / 關閉說明' },
];

export function buildHelpOverlay(view) {
  if (!view.showHelp) return null;

  const rows = SHORTCUTS.map((s) =>
    el('div', { style: 'display:flex; align-items:center; gap:14px; padding:8px 0; border-bottom:1px solid #f0f2f6;' }, [
      el('div', { style: 'display:flex; gap:5px; flex:none; min-width:120px;' }, s.keys.map((k) => (k === '–' ? el('span', { style: 'color:#aab2bd; align-self:center;' }, '–') : el('span', { class: 'kbd' }, k)))),
      el('span', { style: 'font-size:13.5px; color:#3a4453;' }, s.desc),
    ])
  );

  const panel = el('div', {
    style: 'width:420px; max-width:92vw; background:#fff; border-radius:16px; padding:22px 26px; box-shadow:0 24px 60px rgba(20,28,42,0.28);',
    onClick: (e) => e.stopPropagation(),
  }, [
    el('div', { style: 'display:flex; align-items:center; margin-bottom:12px;' }, [
      el('span', { style: 'font-size:15px; font-weight:700; color:#1b2432;' }, '⌨ 鍵盤快捷鍵'),
      el('button', { style: 'margin-left:auto; border:none; background:none; font-size:18px; color:#9aa4b2; cursor:pointer; line-height:1;', onClick: view.onCloseHelp, title: '關閉' }, '✕'),
    ]),
    el('div', {}, rows),
    el('div', { style: 'margin-top:14px; font-size:11.5px; color:#9aa4b2; line-height:1.5;' }, '在搜尋框或文字編輯區輸入時，快捷鍵不會觸發（Esc 除外）。'),
  ]);

  return el('div', { class: 'kbd-overlay', onClick: view.onCloseHelp }, [panel]);
}
