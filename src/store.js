// Central state store with pub/sub. Review annotations are auto-persisted to
// localStorage whenever `records` change, keyed by the current dataset.
import { makeSampleRecords, SAMPLE_FILE_NAME } from './sampleData.js';
import { datasetKeyFor, loadAnnotations, applyAnnotations, saveAnnotations, clearAnnotations } from './persistence.js';

const FILTER_DEFAULTS = {
  uploadError: '', search: '', statusFilter: 'all', reviewedFilter: 'all',
  emptyRefOnly: false, sort: 'default', editingId: null, answerDraft: '', expanded: {},
};

function hydrate(sourceRecords, fileName) {
  const datasetKey = datasetKeyFor(fileName, sourceRecords);
  const records = applyAnnotations(sourceRecords, loadAnnotations(datasetKey));
  return { pristine: sourceRecords, records, datasetKey, fileName };
}

export function createStore() {
  const listeners = new Set();

  const sample = makeSampleRecords();
  let state = {
    ...hydrate(sample, SAMPLE_FILE_NAME),
    isSample: true,
    selectedId: sample[0].id,
    showHelp: false,
    ...FILTER_DEFAULTS,
  };

  const notify = () => listeners.forEach((fn) => fn(state));

  function commit(patch) {
    state = { ...state, ...patch };
    if ('records' in patch && state.datasetKey) saveAnnotations(state.datasetKey, state.records);
    notify();
  }

  return {
    getState: () => state,
    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    setState(patch) {
      commit(typeof patch === 'function' ? patch(state) : patch);
    },
    // Replace the whole batch (upload), applying any saved annotations for it.
    loadRecords(sourceRecords, fileName, isSample) {
      commit({
        ...hydrate(sourceRecords, fileName),
        isSample: !!isSample,
        selectedId: sourceRecords[0]?.id ?? null,
        ...FILTER_DEFAULTS,
      });
    },
    // Discard this batch's saved annotations and revert to the source values.
    resetAnnotations() {
      if (state.datasetKey) clearAnnotations(state.datasetKey);
      commit({ records: state.pristine.slice(), editingId: null, answerDraft: '' });
    },
  };
}
