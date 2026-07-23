// Global keyboard shortcuts for fast reviewing. Shortcuts are suppressed while
// the user is typing in an input/textarea/select (Escape still works there).
import { LABELS } from './taxonomy.js';

const LABEL_KEYS = LABELS.map((l) => l.key);

function isEditable(elm) {
  if (!elm) return false;
  const tag = elm.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || elm.isContentEditable;
}

function focusSearch() {
  const s = document.querySelector('[data-fk="search"]');
  if (s) s.focus();
}

export function attachKeyboard(store, actions) {
  document.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;

    const editable = isEditable(e.target);

    if (e.key === 'Escape') {
      if (store.getState().showHelp) actions.closeHelp();
      else if (store.getState().editingId) actions.cancelEdit();
      else if (editable) e.target.blur();
      return;
    }

    // While typing, let every other key through.
    if (editable) return;

    switch (e.key) {
      case 'j':
      case 'ArrowDown':
        e.preventDefault();
        actions.moveSelection(1);
        return;
      case 'k':
      case 'ArrowUp':
        e.preventDefault();
        actions.moveSelection(-1);
        return;
      case 'f':
        e.preventDefault();
        actions.toggleFlag();
        return;
      case 'd':
        e.preventDefault();
        actions.toggleDone();
        return;
      case 'e':
        e.preventDefault();
        actions.startEdit();
        requestAnimationFrame(() => {
          const ta = document.querySelector('[data-fk="answer"]');
          if (ta) {
            ta.focus();
            ta.setSelectionRange(ta.value.length, ta.value.length);
          }
        });
        return;
      case '/':
        e.preventDefault();
        focusSearch();
        return;
      case '?':
        e.preventDefault();
        actions.toggleHelp();
        return;
      default:
        if (e.key >= '1' && e.key <= '5') {
          e.preventDefault();
          actions.setReviewLabel(LABEL_KEYS[+e.key - 1]);
        }
    }
  });
}
