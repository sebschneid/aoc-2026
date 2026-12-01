"""Day 1 — Dusty Shed: product of the three most (part 1) / least (part 2) common IDs.

IDs are 3-digit numbers, so besides hashing (dict/Counter) a plain counting array
indexed by ID works. Variants compare the approaches; ``part1`` is the fastest in Python.
"""

from collections import Counter
from collections.abc import Callable
from heapq import nlargest, nsmallest
from math import prod


def part1(text: str) -> int:
    """Counter over the raw strings: no int parsing for 2000 lines, only for the 3 winners."""
    return prod(int(id_) for id_, _ in Counter(text.split()).most_common(3))


def part1_counter(text: str) -> int:
    """Idiomatic: parse to ints, Counter.most_common (heapq.nlargest under the hood)."""
    return prod(id_ for id_, _ in Counter(map(int, text.split())).most_common(3))


def part1_dict(text: str) -> int:
    """Hand-rolled dict counting + full sort."""
    counts: dict[int, int] = {}
    for line in text.split():
        id_ = int(line)
        counts[id_] = counts.get(id_, 0) + 1
    top = sorted(counts.items(), key=lambda kv: kv[1], reverse=True)[:3]
    return prod(id_ for id_, _ in top)


def part1_array(text: str) -> int:
    """Counting array indexed by ID (no hashing) + nlargest over 1000 slots."""
    counts = [0] * 1000
    for line in text.split():
        counts[int(line)] += 1
    return prod(nlargest(3, range(1000), key=counts.__getitem__))


def part1_pandas(text: str) -> int:
    """value_counts() sorts by frequency; take the first three index labels."""
    import io

    import pandas as pd  # lazy: only this variant needs it (and Pyodide must download it)

    ids = pd.read_csv(io.StringIO(text), header=None).iloc[:, 0]
    return int(ids.value_counts().index[:3].to_series().prod())


def part2(text: str) -> int:
    """Same raw-string Counter; nsmallest is a partial selection (no full sort)."""
    counts = Counter(text.split())
    return prod(int(id_) for id_ in nsmallest(3, counts, key=counts.__getitem__))


def part2_counter(text: str) -> int:
    """most_common() without k sorts everything; take the last three."""
    return prod(id_ for id_, _ in Counter(map(int, text.split())).most_common()[-3:])


def part2_dict(text: str) -> int:
    counts: dict[int, int] = {}
    for line in text.split():
        id_ = int(line)
        counts[id_] = counts.get(id_, 0) + 1
    return prod(id_ for id_, _ in sorted(counts.items(), key=lambda kv: kv[1])[:3])


def part2_array(text: str) -> int:
    """Pitfall: IDs that never occur have count 0 — they must be skipped."""
    counts = [0] * 1000
    for line in text.split():
        counts[int(line)] += 1
    return prod(nsmallest(3, (i for i in range(1000) if counts[i]), key=counts.__getitem__))


def part2_pandas(text: str) -> int:
    import io

    import pandas as pd

    ids = pd.read_csv(io.StringIO(text), header=None).iloc[:, 0]
    return int(ids.value_counts(ascending=True).index[:3].to_series().prod())


SOLUTIONS: dict[str, Callable[[str], int | str]] = {
    "part1": part1,
    "part1_counter": part1_counter,
    "part1_dict": part1_dict,
    "part1_array": part1_array,
    "part1_pandas": part1_pandas,
    "part2": part2,
    "part2_counter": part2_counter,
    "part2_dict": part2_dict,
    "part2_array": part2_array,
    "part2_pandas": part2_pandas,
}
