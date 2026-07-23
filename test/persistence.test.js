import { describe, it, expect, beforeEach } from 'vitest';
import {
  datasetKeyFor, annotationsOf, applyAnnotations,
  saveAnnotations, loadAnnotations, clearAnnotations, hasSaved,
} from '../src/persistence.js';

const rec = (over) => ({
  id: 'r1', reviewLabel: null, flagged: false, done: false, note: '', editedAnswer: null,
  buLabel: 'correct', ...over,
});

beforeEach(() => localStorage.clear());

describe('datasetKeyFor', () => {
  it('is stable for the same batch and distinct across batches', () => {
    const a = [rec({ id: 'x' }), rec({ id: 'y' })];
    expect(datasetKeyFor('f.xlsx', a)).toBe(datasetKeyFor('f.xlsx', a));
    expect(datasetKeyFor('f.xlsx', a)).not.toBe(datasetKeyFor('g.xlsx', a));
    expect(datasetKeyFor('f.xlsx', a)).not.toBe(datasetKeyFor('f.xlsx', [rec({ id: 'x' }), rec({ id: 'z' })]));
  });
});

describe('annotationsOf / applyAnnotations', () => {
  it('extracts and re-applies only annotation fields, immutably', () => {
    const source = [rec({ id: 'a' }), rec({ id: 'b' })];
    const edited = [rec({ id: 'a', reviewLabel: 'source', flagged: true, note: 'x' }), rec({ id: 'b', done: true })];
    const ann = annotationsOf(edited);

    const applied = applyAnnotations(source, ann);
    expect(applied[0]).toMatchObject({ reviewLabel: 'source', flagged: true, note: 'x' });
    expect(applied[1].done).toBe(true);
    expect(source[0].reviewLabel).toBe(null); // original untouched
  });

  it('leaves records without saved annotations unchanged', () => {
    const source = [rec({ id: 'a' })];
    expect(applyAnnotations(source, { other: { flagged: true } })[0].flagged).toBe(false);
    expect(applyAnnotations(source, null)).toBe(source);
  });
});

describe('save / load / clear round-trip', () => {
  it('persists and restores annotations by key', () => {
    const key = 'k1';
    const records = [rec({ id: 'a', reviewLabel: 'nonsense', done: true, note: 'hi' })];
    expect(hasSaved(key)).toBe(false);
    saveAnnotations(key, records);
    expect(hasSaved(key)).toBe(true);

    const loaded = loadAnnotations(key);
    expect(loaded.a).toMatchObject({ reviewLabel: 'nonsense', done: true, note: 'hi' });

    clearAnnotations(key);
    expect(hasSaved(key)).toBe(false);
    expect(loadAnnotations(key)).toBe(null);
  });

  it('keeps datasets independent', () => {
    saveAnnotations('k1', [rec({ id: 'a', flagged: true })]);
    saveAnnotations('k2', [rec({ id: 'a', flagged: false })]);
    expect(loadAnnotations('k1').a.flagged).toBe(true);
    expect(loadAnnotations('k2').a.flagged).toBe(false);
  });
});
