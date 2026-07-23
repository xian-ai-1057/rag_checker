"""Record model and pure derivations over a single record. No I/O, no state."""
from dataclasses import dataclass, field


@dataclass
class Ref:
    title: str
    content: str = ""


@dataclass
class Record:
    id: str
    question: str = ""
    answer: str = ""
    re_time: str = ""
    bu_label: str = "other"
    note: str = ""
    refs: list = field(default_factory=list)
    review_label: str | None = None
    flagged: bool = False
    done: bool = False
    edited_answer: str | None = None


# The reviewer's verdict wins over the BU self-assessment when present.
def eff_label(r):
    return r.review_label or r.bu_label


def is_empty(v):
    return not v or str(v).strip() == ""


def all_refs_empty(r):
    return len(r.refs) > 0 and all(is_empty(x.content) for x in r.refs)


def some_ref_empty(r):
    return sum(1 for x in r.refs if is_empty(x.content))


def answer_display(r):
    return r.edited_answer if r.edited_answer is not None else r.answer
