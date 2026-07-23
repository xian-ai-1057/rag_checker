import { el } from '../dom.js';
import { ACCENT } from '../viewModel.js';

function uploadControl(view) {
  const input = el('input', { type: 'file', accept: '.xlsx,.xls,.csv', style: 'display:none;', onChange: view.onUpload });
  return el(
    'label',
    { class: 'up-btn', style: 'display:flex; align-items:center; gap:7px; margin-left:8px; padding:8px 14px; border-radius:9px; font-size:13px; font-weight:600; cursor:pointer; border:1px solid #d7dde5; background:#fff; color:#3a4453;' },
    [el('span', { style: 'font-size:14px;' }, '⤒'), view.uploadLabel, input]
  );
}

function exportButton(view) {
  const disabled = !view.canExport;
  const b = el(
    'button',
    {
      class: disabled ? '' : 'ghost-btn',
      style: `display:flex; align-items:center; gap:7px; padding:8px 14px; border-radius:9px; font-size:13px; font-weight:600; cursor:${disabled ? 'not-allowed' : 'pointer'}; border:1px solid #d7dde5; background:#fff; color:${disabled ? '#aab2bd' : '#3a4453'};`,
      onClick: disabled ? null : view.onExport,
      title: '匯出審核結果為 Excel',
    },
    [el('span', { style: 'font-size:14px;' }, '⤓'), '匯出結果']
  );
  return b;
}

export function buildHeader(view) {
  const brand = el('div', { style: 'display:flex; align-items:center; gap:12px;' }, [
    el('div', { style: `width:40px; height:40px; border-radius:10px; background:${ACCENT}; color:#fff; display:flex; align-items:center; justify-content:center; font-weight:900; font-size:15px; letter-spacing:0.5px;` }, 'QA'),
    el('div', { style: 'line-height:1.25; min-width:0;' }, [
      el('div', { style: 'font-weight:700; font-size:16px; white-space:nowrap;' }, 'RAG QA 品質審核台'),
      el('div', { style: "font-size:12px; color:#8791a0; font-family:'IBM Plex Mono',monospace; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; max-width:230px;", title: view.fileName }, view.fileName),
    ]),
    uploadControl(view),
    exportButton(view),
    el('button', {
      class: 'ghost-btn',
      style: 'display:flex; align-items:center; justify-content:center; width:38px; height:38px; border-radius:9px; border:1px solid #d7dde5; background:#fff; color:#5a6472; cursor:pointer; font-size:15px;',
      title: '鍵盤快捷鍵 (?)',
      onClick: view.onToggleHelp,
    }, '⌨'),
    view.isSample ? el('span', { style: 'font-size:11px; font-weight:600; color:#b7791f; background:#fbf3d9; padding:3px 9px; border-radius:6px;' }, '範例資料') : null,
  ]);

  const progress = el('div', { style: 'display:flex; align-items:center; gap:12px;' }, [
    el('div', { style: `width:44px; height:44px; border-radius:50%; background:${view.ringStyle}; display:flex; align-items:center; justify-content:center;` }, [
      el('div', { style: 'width:34px; height:34px; border-radius:50%; background:#fff; display:flex; align-items:center; justify-content:center; font-weight:700; font-size:12px; color:#1b2432;' }, view.pct + '%'),
    ]),
    el('div', { style: 'line-height:1.3;' }, [
      el('div', { style: 'font-size:12px; color:#8791a0;' }, '審核進度'),
      el('div', { style: 'font-size:13px; font-weight:600;' }, view.doneLabel),
    ]),
  ]);

  const labelStats = el('div', { style: 'display:flex; gap:6px;' }, view.labelStats.map((sstat) =>
    el('div', { style: 'display:flex; align-items:center; gap:6px; padding:6px 9px 6px 8px; border-radius:9px; background:#f5f7fa; border:1px solid #e8ecf1;' }, [
      el('span', { style: `width:9px; height:9px; border-radius:50%; background:${sstat.color};` }),
      el('span', { style: 'font-size:12px; color:#5a6472; white-space:nowrap;' }, sstat.name),
      el('span', { style: 'font-size:13px; font-weight:700; color:#1b2432;' }, sstat.count),
    ])
  ));

  const divider = () => el('div', { style: 'width:1px; height:34px; background:#e4e8ee;' });

  const right = el('div', { style: 'margin-left:auto; display:flex; align-items:center; gap:12px; flex:none;' }, [
    progress, divider(), labelStats,
  ]);

  return el('header', { style: 'display:flex; align-items:center; gap:16px; padding:12px 18px; background:#ffffff; border-bottom:1px solid #dfe3ea; flex:none; z-index:2;' }, [brand, right]);
}
