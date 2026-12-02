"""Day 2 — Fulminating Farmland: total distance of a robot hopping along a repeating
``roygbv`` strip of waypoints, always to the next waypoint of the instructed color.

Variants (same name = same algorithm in every language):

* ``part1``       lookup table of all 36 (current, destination) distances, summed along the program
* ``part1_mod``   no table: distance = (destination - current - 1) mod 6 + 1 on color indices
* ``part1_laps``  telescoping sum: total = index(last) + 6 * (#steps where destination index <= current index)

Part 2 rearranges the program greedily (always the instruction that moves furthest):

* ``part2``         literal greedy simulation: per step, pick the remaining color with the largest DISTANCE
* ``part2_groups``  colors are used up group by group in backward cycle order (r, v, b, g, y, o);
                    each group costs its transition distance + 6 per further instruction
* ``part2_laps``    the group costs telescope: total = 6 * n - backward offset of the last group
"""

from collections import Counter
from collections.abc import Callable

COLORS = "roygbv"
COLOR_INDEX = {color: index for index, color in enumerate(COLORS)}
START = "r"
CYCLE = len(COLORS)


def step_distance(current_index: int, destination_index: int) -> int:
    """Distance to the next waypoint of the destination color: 1 … 6 (same color = full lap)."""
    return (destination_index - current_index - 1) % CYCLE + 1


# (current, destination) -> distance, e.g. ("r", "o") -> 1, ("r", "r") -> 6, ("v", "y") -> 3
DISTANCE = {
    (current, destination): step_distance(COLOR_INDEX[current], COLOR_INDEX[destination])
    for current in COLORS
    for destination in COLORS
}


def program(text: str) -> str:
    return text.strip()


# ---------------------------------------------------------------- part 1


def part1(text: str) -> int:
    instructions = program(text)
    # zip pairs each step's position with its destination; sum/map run the loop in C
    steps = zip(START + instructions, instructions)
    return sum(map(DISTANCE.__getitem__, steps))


def part1_mod(text: str) -> int:
    current_index = total = 0
    for color in program(text):
        destination_index = COLOR_INDEX[color]
        # Python's % is never negative for a positive divisor, so no correction needed
        total += (destination_index - current_index - 1) % CYCLE + 1
        current_index = destination_index
    return total


def part1_laps(text: str) -> int:
    """Each step moves destination - current (+6 if it wraps). Summed, the differences telescope
    to last - start, so only the number of wraps (destination <= current) matters."""
    indices = [COLOR_INDEX[START], *map(COLOR_INDEX.__getitem__, program(text))]
    wraps = sum(destination <= current for current, destination in zip(indices, indices[1:]))
    return indices[-1] + CYCLE * wraps


# ---------------------------------------------------------------- part 2

# backward cycle order from red: same color (6) > previous color (5) > ... > next color (1)
BACKWARD = "rvbgyo"


def part2(text: str) -> int:
    """Simulate the rule literally: O(6 n), reusing part 1's distance table."""
    remaining = Counter(program(text))
    current, total = START, 0
    for _ in range(remaining.total()):
        available = (color for color in remaining if remaining[color])
        furthest = max(available, key=lambda color: DISTANCE[current, color])
        total += DISTANCE[current, furthest]
        remaining[furthest] -= 1
        current = furthest
    return total


def part2_groups(text: str) -> int:
    """Groups in backward order: first instruction of a group = transition, the rest = 6 each."""
    counts = Counter(program(text))
    current, total = START, 0
    for color in BACKWARD:
        if counts[color]:
            total += DISTANCE[current, color] + CYCLE * (counts[color] - 1)
            current = color
    return total


def part2_laps(text: str) -> int:
    """Each group costs 6 * count minus its backward gap; the gaps telescope to the
    backward offset of the last group visited (the present color furthest back)."""
    instructions = program(text)
    last_group_offset = max(BACKWARD.index(color) for color in set(instructions))
    return CYCLE * len(instructions) - last_group_offset


SOLUTIONS: dict[str, Callable[[str], int | str]] = {
    "part1": part1,
    "part1_mod": part1_mod,
    "part1_laps": part1_laps,
    "part2": part2,
    "part2_groups": part2_groups,
    "part2_laps": part2_laps,
}
