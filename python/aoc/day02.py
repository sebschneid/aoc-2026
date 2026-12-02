"""Day 2 — Fulminating Farmland: total distance of a robot hopping along a repeating
``roygbv`` strip of waypoints, always to the next waypoint of the instructed color.

Variants (same name = same algorithm in every language):

* ``part1``       lookup table of all 36 (current, destination) distances, summed along the program
* ``part1_mod``   no table: distance = (dest - cur - 1) mod 6 + 1 on color indices
* ``part1_laps``  telescoping sum: total = index(last) + 6 * (#steps where dest index <= current index)

Part 2 rearranges the program greedily (always the instruction that moves furthest):

* ``part2``         literal greedy simulation: per step, pick the remaining color with the largest DIST
* ``part2_groups``  colors are used up group by group in backward cycle order (r, v, b, g, y, o);
                    each group costs its transition distance + 6 per further instruction
* ``part2_laps``    the group costs telescope: total = 6 * n - backward offset of the last group
"""

from collections import Counter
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


# ---------------------------------------------------------------- part 2

# backward cycle order from red: same color (6) > previous color (5) > ... > next color (1)
BACKWARD = "rvbgyo"


def part2(text: str) -> int:
    """Simulate the rule literally: O(6 n), reusing part 1's distance table."""
    left = Counter(program(text))
    pos, total = START, 0
    for _ in range(left.total()):
        nxt = max((c for c in left if left[c]), key=lambda c: DIST[pos, c])
        total += DIST[pos, nxt]
        left[nxt] -= 1
        pos = nxt
    return total


def part2_groups(text: str) -> int:
    """Groups in backward order: first instruction of a group = transition, the rest = 6 each."""
    counts = Counter(program(text))
    pos, total = START, 0
    for c in BACKWARD:
        if counts[c]:
            total += DIST[pos, c] + 6 * (counts[c] - 1)
            pos = c
    return total


def part2_laps(text: str) -> int:
    """Each group costs 6 * count minus its backward gap; the gaps telescope to the
    backward offset of the last group visited (the present color furthest back)."""
    prog = program(text)
    return 6 * len(prog) - max(BACKWARD.index(c) for c in set(prog))


SOLUTIONS: dict[str, Callable[[str], int | str]] = {
    "part1": part1,
    "part1_mod": part1_mod,
    "part1_laps": part1_laps,
    "part2": part2,
    "part2_groups": part2_groups,
    "part2_laps": part2_laps,
}
