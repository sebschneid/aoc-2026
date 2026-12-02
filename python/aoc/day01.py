"""Day 1 — Dusty Shed: product of the three most (part 1) / least (part 2) common IDs.

Variants (same name = same algorithm in every language):

* ``partN``         hash map counting + full sort (the straightforward baseline)
* ``partN_array``   counting array indexed by ID (IDs < 1000) + partial top-3 selection
* ``partN_counter`` Python idiom: ``Counter`` over the raw strings (no int parsing)
* ``partN_pandas``  Python idiom: ``value_counts()``
"""

from collections import Counter
from collections.abc import Callable
from heapq import nlargest, nsmallest
from math import prod

MAX_ID = 1000


# ---------------------------------------------------------------- hash map + sort


def count_hashmap(text: str) -> dict[int, int]:
    counts: dict[int, int] = {}
    for line in text.split():
        id_ = int(line)
        counts[id_] = counts.get(id_, 0) + 1
    return counts


def sort3(counts: dict[int, int], most: bool) -> list[int]:
    """Full sort by count, O(d log d), then take three."""
    return sorted(counts, key=counts.__getitem__, reverse=most)[:3]


def part1(text: str) -> int:
    return prod(sort3(count_hashmap(text), most=True))


def part2(text: str) -> int:
    return prod(sort3(count_hashmap(text), most=False))


# ---------------------------------------------------------------- counting array + selection


def count_array(text: str) -> list[int]:
    counts = [0] * MAX_ID
    for line in text.split():
        counts[int(line)] += 1
    return counts


def select3(counts: list[int], most: bool) -> list[int]:
    """Partial selection, O(d). Slots with count 0 (IDs that never occur) are skipped.

    JS/Rust do this in one hand-written pass; in Python the C-implemented heapq is faster.
    """
    seen_ids = (id_ for id_ in range(MAX_ID) if counts[id_])
    pick = nlargest if most else nsmallest
    return pick(3, seen_ids, key=counts.__getitem__)


def part1_array(text: str) -> int:
    return prod(select3(count_array(text), most=True))


def part2_array(text: str) -> int:
    return prod(select3(count_array(text), most=False))


# ---------------------------------------------------------------- Python idioms


def counter3(text: str, most: bool) -> list[int]:
    """Counter over raw strings: the counting loop runs in C, and only 3 strings get parsed."""
    counts = Counter(text.split())
    pick = nlargest if most else nsmallest
    return [int(id_text) for id_text in pick(3, counts, key=counts.__getitem__)]


def part1_counter(text: str) -> int:
    return prod(counter3(text, most=True))


def part2_counter(text: str) -> int:
    return prod(counter3(text, most=False))


def pandas3(text: str, most: bool) -> list[int]:
    import io

    import pandas as pd  # lazy: only these variants need it (Pyodide downloads it on demand)

    ids = pd.read_csv(io.StringIO(text), header=None).iloc[:, 0]
    return [int(id_) for id_ in ids.value_counts(ascending=not most).index[:3]]


def part1_pandas(text: str) -> int:
    return prod(pandas3(text, most=True))


def part2_pandas(text: str) -> int:
    return prod(pandas3(text, most=False))


SOLUTIONS: dict[str, Callable[[str], int | str]] = {
    "part1": part1,
    "part1_array": part1_array,
    "part1_counter": part1_counter,
    "part1_pandas": part1_pandas,
    "part2": part2,
    "part2_array": part2_array,
    "part2_counter": part2_counter,
    "part2_pandas": part2_pandas,
}
