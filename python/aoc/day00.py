"""Day 0 — Wall Hopper (self-made demo puzzle, not an AoC puzzle).

A maze of ``#`` walls with start ``S`` and end ``E``; moves are 4-neighbour steps.

* Part 1: length of the shortest path S → E.
* Part 2: shortest path if you may remove exactly one interior wall.

The grid is stored flat (index = y * w + x), so neighbours are ``i ± 1`` and
``i ± w``. Because the border is all walls, expanding only open cells never
leaves the grid — no bounds checks needed.
"""

from collections import deque
from collections.abc import Callable

INF = float("inf")


def parse(text: str) -> tuple[list[bool], int, int, int, int]:
    """Returns (open cells, width, height, start index, end index)."""
    lines = [line.rstrip() for line in text.strip().splitlines()]
    w, h = len(lines[0]), len(lines)
    flat = "".join(lines)
    return [c != "#" for c in flat], w, h, flat.index("S"), flat.index("E")


def bfs(open_: list[bool], w: int, src: int) -> list[int]:
    """Distance from ``src`` to every cell (-1 = unreachable)."""
    dist = [-1] * len(open_)
    dist[src] = 0
    queue = deque([src])
    while queue:
        cell = queue.popleft()
        d = dist[cell] + 1
        for n in (cell - 1, cell + 1, cell - w, cell + w):
            if open_[n] and dist[n] < 0:
                dist[n] = d
                queue.append(n)
    return dist


def interior_walls(open_: list[bool], w: int, h: int) -> list[int]:
    return [y * w + x for y in range(1, h - 1) for x in range(1, w - 1) if not open_[y * w + x]]


def part1(text: str) -> int:
    open_, w, _, start, end = parse(text)
    return bfs(open_, w, start)[end]


def part2_naive(text: str) -> int:
    """Remove each wall in turn and re-run BFS: O(walls · cells)."""
    open_, w, h, start, end = parse(text)
    base = bfs(open_, w, start)[end]
    best = base if base >= 0 else INF
    for wall in interior_walls(open_, w, h):
        open_[wall] = True
        d = bfs(open_, w, start)[end]
        open_[wall] = False
        if 0 <= d < best:
            best = d
    return int(best)


def part2(text: str) -> int:
    """Two BFS (from S and from E), then check each wall in O(1): O(cells)."""
    open_, w, h, start, end = parse(text)
    d_start, d_end = bfs(open_, w, start), bfs(open_, w, end)
    best = d_start[end] if d_start[end] >= 0 else INF
    for wall in interior_walls(open_, w, h):
        nbrs = (wall - 1, wall + 1, wall - w, wall + w)
        to_wall = min((d_start[n] for n in nbrs if d_start[n] >= 0), default=INF)
        from_wall = min((d_end[n] for n in nbrs if d_end[n] >= 0), default=INF)
        best = min(best, to_wall + 2 + from_wall)
    return int(best)


SOLUTIONS: dict[str, Callable[[str], int | str]] = {
    "part1": part1,
    "part2": part2,
    "part2_naive": part2_naive,
}
