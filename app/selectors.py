"""Pure derivations over the record list — filters, sort, and batch stats."""
from .taxonomy import SEVERITY, LABELS
from .models import eff_label, all_refs_empty


def build_filtered(records, s):
    """Apply the sidebar's search / label / reviewed / empty-ref filters and sort."""
    items = list(records)

    if s.search:
        k = s.search.lower()

        def haystack(r):
            refs = " ".join(x.title + x.content for x in r.refs)
            return (r.question + r.answer + refs + r.id).lower()

        items = [r for r in items if k in haystack(r)]

    if s.status_filter == "flagged":
        items = [r for r in items if r.flagged]
    elif s.status_filter != "all":
        items = [r for r in items if eff_label(r) == s.status_filter]

    if s.reviewed_filter == "pending":
        items = [r for r in items if not r.done]
    elif s.reviewed_filter == "done":
        items = [r for r in items if r.done]

    if s.empty_ref_only:
        items = [r for r in items if all_refs_empty(r)]

    # Python's sort is stable, matching the design's pending-first / severity order.
    if s.sort == "pending":
        items.sort(key=lambda r: 1 if r.done else 0)
    elif s.sort == "severity":
        items.sort(key=lambda r: SEVERITY.get(eff_label(r), 9))

    return items


def compute_stats(records):
    """Batch-level overview counts used by the header and count bar."""
    total = len(records)
    done = sum(1 for r in records if r.done)
    return {
        "total": total,
        "done": done,
        "pct": round(done / total * 100) if total else 0,
        "flagged": sum(1 for r in records if r.flagged),
        "empty_ref": sum(1 for r in records if all_refs_empty(r)),
        "by_label": [
            {
                "key": label.key,
                "name": label.name,
                "color": label.color,
                "count": sum(1 for r in records if eff_label(r) == label.key),
            }
            for label in LABELS
        ],
    }
