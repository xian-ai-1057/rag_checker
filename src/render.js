// Full-rebuild renderer (mirrors the design's React data-flow). Focus and caret
// position are captured before the rebuild and restored after, so typing in the
// search box or the editable text areas is not interrupted.
import { el } from './dom.js';
import { buildHeader } from './components/header.js';
import { buildSidebar } from './components/sidebar.js';
import { buildMain } from './components/detail.js';
import { buildHelpOverlay } from './components/help.js';

function captureFocus() {
  const active = document.activeElement;
  if (active && active.dataset && active.dataset.fk) {
    let selStart = null;
    let selEnd = null;
    try {
      selStart = active.selectionStart;
      selEnd = active.selectionEnd;
    } catch {
      /* element without text selection */
    }
    return { fk: active.dataset.fk, selStart, selEnd };
  }
  return null;
}

function restoreFocus(root, snap) {
  if (!snap) return;
  const target = root.querySelector(`[data-fk="${snap.fk}"]`);
  if (!target) return;
  target.focus();
  if (snap.selStart != null) {
    try {
      target.setSelectionRange(snap.selStart, snap.selEnd);
    } catch {
      /* not a text field */
    }
  }
}

export function createRenderer(root) {
  return function render(view) {
    const snap = captureFocus();

    const shell = el('div', { style: 'display:flex; flex-direction:column; height:100vh; background:#eef1f5; color:#1b2432; overflow:hidden;' }, [
      buildHeader(view),
      view.uploadError ? el('div', { style: 'flex:none; padding:9px 22px; background:#fdf4f4; border-bottom:1px solid #f3c6c6; color:#b91c1c; font-size:13px; font-weight:600;' }, '⚠ ' + view.uploadError) : null,
      el('div', { style: 'display:flex; flex:1; min-height:0;' }, [buildSidebar(view), buildMain(view)]),
      buildHelpOverlay(view),
    ]);

    root.textContent = '';
    root.appendChild(shell);
    restoreFocus(root, snap);
  };
}
