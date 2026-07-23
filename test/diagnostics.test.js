import { describe, it, expect } from 'vitest';
import { diagnose, diagWrapColors } from '../src/diagnostics.js';

const rec = (over) => ({
  question: '這是一個夠長的問題嗎？', answer: '這是一個足夠長度的回答內容。', editedAnswer: null,
  refs: [{ content: 'a' }], ...over,
});

describe('diagnose', () => {
  it('returns green when nothing is wrong', () => {
    const out = diagnose(rec());
    expect(out).toHaveLength(1);
    expect(out[0].color).toBe('#16a34a');
  });

  it('flags all-empty references in red', () => {
    const out = diagnose(rec({ refs: [{ content: '' }, { content: '' }] }));
    expect(out.some((d) => d.color === '#dc2626')).toBe(true);
  });

  it('warns about a partially empty reference set', () => {
    const out = diagnose(rec({ refs: [{ content: 'a' }, { content: '' }] }));
    expect(out.some((d) => d.text.includes('reference 為空'))).toBe(true);
  });

  it('warns about short questions and answers', () => {
    const out = diagnose(rec({ question: '利率', answer: '短' }));
    expect(out.some((d) => d.text.includes('問題過短'))).toBe(true);
    expect(out.some((d) => d.text.includes('回答過短'))).toBe(true);
  });

  it('diagnoses against the edited answer when present', () => {
    const out = diagnose(rec({ answer: '短', editedAnswer: '這是一個足夠長度的修正後回答。' }));
    expect(out.some((d) => d.text.includes('回答過短'))).toBe(false);
  });
});

describe('diagWrapColors', () => {
  it('escalates to red, then amber, then green', () => {
    expect(diagWrapColors([{ color: '#dc2626' }]).bg).toBe('#fdf4f4');
    expect(diagWrapColors([{ color: '#caa10a' }]).bg).toBe('#fdfaf0');
    expect(diagWrapColors([{ color: '#16a34a' }]).bg).toBe('#f2faf4');
  });
});
