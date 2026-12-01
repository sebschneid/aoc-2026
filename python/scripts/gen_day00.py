"""Generates a large random maze for day 0 benchmarks: ``python gen_day00.py [size] > inputs/day00.txt``."""

import random
import sys


def main(size: int = 101, seed: int = 2026) -> None:
    size |= 1  # odd size for a proper cell/wall lattice
    rng = random.Random(seed)
    grid = [["#"] * size for _ in range(size)]
    stack = [(1, 1)]
    grid[1][1] = "."
    while stack:  # randomized DFS → perfect maze (exactly one path between cells)
        x, y = stack[-1]
        nbrs = [(x + dx, y + dy, dx, dy) for dx, dy in ((2, 0), (-2, 0), (0, 2), (0, -2))
                if 0 < x + dx < size - 1 and 0 < y + dy < size - 1 and grid[y + dy][x + dx] == "#"]
        if not nbrs:
            stack.pop()
            continue
        nx, ny, dx, dy = rng.choice(nbrs)
        grid[y + dy // 2][x + dx // 2] = grid[ny][nx] = "."
        stack.append((nx, ny))
    grid[1][1], grid[size - 2][size - 2] = "S", "E"
    print("\n".join("".join(row) for row in grid))


if __name__ == "__main__":
    main(*(int(a) for a in sys.argv[1:2]))
