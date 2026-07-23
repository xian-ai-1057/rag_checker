"""In-memory application state for the (single-user, local) review console.

Review annotations are persisted to SQLite; the rest of the state is ephemeral
UI state (search box, filters, selection, edit mode). A lock guards mutation so
concurrent requests from the same reviewer stay consistent."""
import copy
import threading
from dataclasses import dataclass

from . import persistence
from .sample_data import make_sample_records, SAMPLE_FILE_NAME


@dataclass
class AppState:
    file_name: str
    is_sample: bool
    pristine: list  # source records without annotations
    records: list   # records with saved annotations applied
    dataset_key: str
    selected_id: str | None
    search: str = ""
    status_filter: str = "all"      # all | <label key> | flagged
    reviewed_filter: str = "all"    # all | pending | done
    sort: str = "default"           # default | pending | severity
    empty_ref_only: bool = False
    editing_id: str | None = None
    upload_error: str = ""


lock = threading.RLock()
_state: AppState | None = None


def _hydrate(source_records, file_name, is_sample):
    key = persistence.dataset_key(file_name, source_records)
    records = copy.deepcopy(source_records)
    persistence.apply_annotations(records, persistence.load_annotations(key))
    return AppState(
        file_name=file_name,
        is_sample=is_sample,
        pristine=source_records,
        records=records,
        dataset_key=key,
        selected_id=records[0].id if records else None,
    )


def get_state():
    global _state
    with lock:
        if _state is None:
            _state = _hydrate(make_sample_records(), SAMPLE_FILE_NAME, True)
        return _state


def load_records(source_records, file_name, is_sample=False):
    """Replace the whole batch, applying any saved annotations for it."""
    global _state
    with lock:
        _state = _hydrate(source_records, file_name, is_sample)
        return _state


def reset_annotations():
    """Discard this batch's saved annotations and revert to the source values."""
    with lock:
        s = get_state()
        persistence.clear_annotations(s.dataset_key)
        s.records = copy.deepcopy(s.pristine)
        s.editing_id = None
        return s


def save(s):
    persistence.save_annotations(s.dataset_key, s.records)


def find(s, record_id):
    return next((r for r in s.records if r.id == record_id), None)


def current(s):
    return find(s, s.selected_id) if s.selected_id else None
