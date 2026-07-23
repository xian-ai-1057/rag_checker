// Heuristic quick-diagnosis for a single record. Returns colour-coded lines;
// red (#dc2626) = likely broken, amber (#b7791f/#caa10a) = worth checking,
// green (#16a34a) = nothing obvious.
import { allRefsEmpty, someRefEmpty } from './selectors.js';

export function diagnose(r) {
  const out = [];
  const q = String(r.question || '');
  const a = String(r.editedAnswer ?? r.answer ?? '');

  if (q.length < 5) out.push({ text: '問題過短，語意可能不明確', color: '#b7791f' });
  if (!q.includes('?') && !q.includes('？') && q.length < 10) {
    out.push({ text: '問題缺乏疑問標記，可能非完整問句', color: '#b7791f' });
  }
  if (allRefsEmpty(r)) {
    out.push({ text: '所有 reference 皆為空 — 檢索端可能完全失敗', color: '#dc2626' });
  } else {
    const n = someRefEmpty(r);
    if (n > 0) out.push({ text: `有 ${n} 個 reference 為空，建議確認資料源`, color: '#caa10a' });
  }
  if (a.length < 12) out.push({ text: 'AI 回答過短，可能生成異常', color: '#b7791f' });

  if (out.length === 0) out.push({ text: '未偵測到明顯問題', color: '#16a34a' });
  return out;
}

// Wrapper card colours derived from the worst severity present.
export function diagWrapColors(diagnostics) {
  const hasRed = diagnostics.some((d) => d.color === '#dc2626');
  const hasWarn = diagnostics.some((d) => d.color === '#b7791f' || d.color === '#caa10a');
  return {
    bg: hasRed ? '#fdf4f4' : hasWarn ? '#fdfaf0' : '#f2faf4',
    border: hasRed ? '#f3c6c6' : hasWarn ? '#f0e2b8' : '#cde8d6',
  };
}
