"""SQLite-backed persistence of review annotations, so a reviewer's work
(verdict, flag, done, note, edited answer) survives restarts and re-uploads of
the same batch. Only annotations are stored — never the source data — keyed by
a signature of the dataset so different batches don't collide."""
import hashlib
import os
import sqlite3
import time
from pathlib import Path

DB_PATH = Path(os.environ.get("RAG_DB", Path(__file__).resolve().parent.parent / "data.db"))
MAX_DATASETS = 12  # cap growth; evict least-recently-saved


def _connect():
    con = sqlite3.connect(DB_PATH)
    con.execute(
        """CREATE TABLE IF NOT EXISTS annotations(
            dataset_key   TEXT,
            record_id     TEXT,
            review_label  TEXT,
            flagged       INTEGER,
            done          INTEGER,
            note          TEXT,
            edited_answer TEXT,
            saved_at      REAL,
            PRIMARY KEY (dataset_key, record_id)
        )"""
    )
    return con


def dataset_key(file_name, records):
    """A signature stable across reloads of the same batch, distinct across batches."""
    ids = "|".join(r.id for r in records)
    digest = hashlib.sha1(ids.encode("utf-8")).hexdigest()[:10]
    return f"{file_name}#{len(records)}#{digest}"


def load_annotations(key):
    con = _connect()
    try:
        cur = con.execute(
            "SELECT record_id, review_label, flagged, done, note, edited_answer "
            "FROM annotations WHERE dataset_key = ?",
            (key,),
        )
        out = {}
        for rid, review_label, flagged, done, note, edited_answer in cur.fetchall():
            out[rid] = {
                "review_label": review_label,
                "flagged": bool(flagged),
                "done": bool(done),
                "note": note or "",
                "edited_answer": edited_answer,
            }
        return out
    finally:
        con.close()


def apply_annotations(records, annotations):
    """Merge saved annotations onto fresh records in place."""
    if not annotations:
        return records
    for r in records:
        a = annotations.get(r.id)
        if not a:
            continue
        r.review_label = a["review_label"]
        r.flagged = a["flagged"]
        r.done = a["done"]
        r.note = a["note"]
        r.edited_answer = a["edited_answer"]
    return records


def save_annotations(key, records):
    con = _connect()
    try:
        now = time.time()
        con.executemany(
            "INSERT OR REPLACE INTO annotations"
            "(dataset_key, record_id, review_label, flagged, done, note, edited_answer, saved_at)"
            " VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
            [
                (key, r.id, r.review_label, int(r.flagged), int(r.done),
                 r.note, r.edited_answer, now)
                for r in records
            ],
        )
        # Evict least-recently-saved datasets beyond the cap.
        keys = [
            row[0]
            for row in con.execute(
                "SELECT dataset_key FROM annotations "
                "GROUP BY dataset_key ORDER BY MAX(saved_at) DESC"
            ).fetchall()
        ]
        for stale in keys[MAX_DATASETS:]:
            con.execute("DELETE FROM annotations WHERE dataset_key = ?", (stale,))
        con.commit()
    finally:
        con.close()


def clear_annotations(key):
    con = _connect()
    try:
        con.execute("DELETE FROM annotations WHERE dataset_key = ?", (key,))
        con.commit()
    finally:
        con.close()
