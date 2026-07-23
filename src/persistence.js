// localStorage-backed persistence of review annotations, so a reviewer's work
// (verdict, flag, done, note, edited answer) survives reloads and re-uploads of
// the same batch. Only annotations are stored — never the source data — keyed
// by a signature of the dataset so different batches don't collide.
const STORAGE_KEY = 'rag-qa-review:v1';
const MAX_DATASETS = 12; // cap growth; evict least-recently-saved

const ANNOTATION_FIELDS = ['reviewLabel', 'flagged', 'done', 'note', 'editedAnswer'];

function hasStorage() {
  try {
    return typeof localStorage !== 'undefined' && localStorage !== null;
  } catch {
    return false;
  }
}

// djb2 — small, stable, dependency-free.
function hashString(str) {
  let h = 5381;
  for (let i = 0; i < str.length; i++) h = ((h << 5) + h + str.charCodeAt(i)) & 0xffffffff;
  return (h >>> 0).toString(36);
}

// A signature stable across reloads of the same batch, distinct across batches.
export function datasetKeyFor(fileName, records) {
  const ids = records.map((r) => r.id).join('|');
  return `${fileName}#${records.length}#${hashString(ids)}`;
}

export function annotationsOf(records) {
  const out = {};
  for (const r of records) {
    out[r.id] = {
      reviewLabel: r.reviewLabel ?? null,
      flagged: !!r.flagged,
      done: !!r.done,
      note: r.note ?? '',
      editedAnswer: r.editedAnswer ?? null,
    };
  }
  return out;
}

// Merge saved annotations onto fresh records (immutably). Records absent from
// the saved set keep their loaded values.
export function applyAnnotations(records, annotations) {
  if (!annotations) return records;
  return records.map((r) => {
    const a = annotations[r.id];
    if (!a) return r;
    const patch = {};
    for (const f of ANNOTATION_FIELDS) if (f in a) patch[f] = a[f];
    return { ...r, ...patch };
  });
}

function readStore() {
  if (!hasStorage()) return { version: 1, datasets: {} };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { version: 1, datasets: {} };
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || !parsed.datasets) return { version: 1, datasets: {} };
    return parsed;
  } catch {
    return { version: 1, datasets: {} };
  }
}

function writeStore(store) {
  if (!hasStorage()) return false;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
    return true;
  } catch {
    return false;
  }
}

export function loadAnnotations(key) {
  const entry = readStore().datasets[key];
  return entry ? entry.annotations : null;
}

export function saveAnnotations(key, records) {
  const store = readStore();
  store.datasets[key] = { savedAt: Date.now(), annotations: annotationsOf(records) };

  const keys = Object.keys(store.datasets);
  if (keys.length > MAX_DATASETS) {
    keys
      .sort((a, b) => (store.datasets[a].savedAt || 0) - (store.datasets[b].savedAt || 0))
      .slice(0, keys.length - MAX_DATASETS)
      .forEach((k) => delete store.datasets[k]);
  }
  return writeStore(store);
}

export function clearAnnotations(key) {
  const store = readStore();
  if (store.datasets[key]) {
    delete store.datasets[key];
    return writeStore(store);
  }
  return false;
}

export function hasSaved(key) {
  return !!readStore().datasets[key];
}
