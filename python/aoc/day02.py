"""Day 2 — Fulminating Farmland: total distance of a robot hopping along a repeating
``roygbv`` strip of waypoints, always to the next waypoint of the instructed color.

Variants (same name = same algorithm in every language):

* ``part1``       lookup table of all 36 (current, destination) distances, summed along the program
* ``part1_mod``   no table: distance = (dest - cur - 1) mod 6 + 1 on color indices
* ``part1_laps``  telescoping sum: total = index(last) + 6 * (#steps where dest index <= current index)
"""

from collections.abc import Callable

COLORS = "roygbv"
INDEX = {c: i for i, c in enumerate(COLORS)}
START = "r"

# (current, destination) -> distance, e.g. ("r", "o") -> 1, ("r", "r") -> 6, ("v", "y") -> 3
DIST = {(c, t): (j - i - 1) % 6 + 1 for i, c in enumerate(COLORS) for j, t in enumerate(COLORS)}


def program(text: str) -> str:
    return text.strip()


def part1(text: str) -> int:
    prog = program(text)
    # zip pairs each step's position with its destination; sum/map run the loop in C
    return sum(map(DIST.__getitem__, zip(START + prog, prog)))


def part1_mod(text: str) -> int:
    pos = total = 0
    for c in program(text):
        dest = INDEX[c]
        total += (dest - pos - 1) % 6 + 1  # Python's % is never negative for a positive divisor
        pos = dest
    return total


def part1_laps(text: str) -> int:
    """Each step moves dest - cur (+6 if it wraps). Summed, the differences telescope to
    last - start, so only the number of wraps (dest <= cur) matters."""
    idx = [0, *map(INDEX.__getitem__, program(text))]
    wraps = sum(b <= a for a, b in zip(idx, idx[1:]))
    return idx[-1] + 6 * wraps


SOLUTIONS: dict[str, Callable[[str], int | str]] = {
    "part1": part1,
    "part1_mod": part1_mod,
    "part1_laps": part1_laps,
}
