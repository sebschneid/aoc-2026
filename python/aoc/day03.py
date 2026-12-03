"""Day 3 — Foggy Forest: count grid-aligned squares whose four corners are all trees (``#``).

Variants (same name = same algorithm in every language):

* ``part1``         per tree as top-left corner, try every size d and check the other three corners: O(T · N)
* ``part1_pairs``   per row, every pair of trees (left, right) fixes the size d = right - left;
                    one lookup in row + d decides: O(sum over rows of trees²)
* ``part1_bitset``  rows as bit masks; for each row pair (y, y + d) the shared tree columns are
                    ``row[y] & row[y + d]``, and ``shared & shared >> d`` marks squares: O(N² · N / 64)
* ``part1_numpy``   (Python only) the convolution idea: a kernel with ones on its four corners equals
                    the AND of four shifted copies of the grid, one array operation per size d

Part 2 allows rotated squares. A square is fixed by one corner P and an edge vector v = (dx, dy) with
dx >= 1, dy >= 0; the other corners are P + v, P + v + w and P + w with w = v turned by 90° = (-dy, dx).
Walking around a square, its edges are v turned by 0°, 90°, 180°, 270°: exactly one lies in that quadrant,
so every square is counted exactly once. Part 1 is the special case dy = 0.

* ``part2``         per tree P, every edge vector v that keeps the square inside the grid: O(T · N²)
* ``part2_pairs``   every pair of trees (P, Q) with Q - P in the quadrant is an edge; two lookups decide: O(T²)
* ``part2_bitset``  per edge vector, AND four shifted row masks: O(N² · N · N / 64)
* ``part2_numpy``   (Python only) per edge vector, AND four shifted slices of the grid
"""

from collections.abc import Callable

import numpy as np


def parse(text: str) -> list[str]:
    """Grid rows; row y, column x is a tree iff ``rows[y][x] == "#"``."""
    return text.split()


# ---------------------------------------------------------------- part 1


def part1(text: str) -> int:
    rows = parse(text)
    height, width = len(rows), len(rows[0])
    squares = 0
    for top, row in enumerate(rows):
        for left, cell in enumerate(row):
            if cell != "#":
                continue
            for size in range(1, min(height - top, width - left)):
                bottom_row = rows[top + size]
                right = left + size
                if row[right] == "#" and bottom_row[left] == "#" and bottom_row[right] == "#":
                    squares += 1
    return squares


def part1_pairs(text: str) -> int:
    rows = parse(text)
    height = len(rows)
    squares = 0
    for top, row in enumerate(rows):
        trees = [x for x, cell in enumerate(row) if cell == "#"]
        for index, left in enumerate(trees):
            for right in trees[index + 1 :]:
                size = right - left
                if top + size >= height:
                    break  # trees are sorted: every further partner is even wider
                bottom_row = rows[top + size]
                if bottom_row[left] == "#" and bottom_row[right] == "#":
                    squares += 1
    return squares


def row_masks(rows: list[str]) -> list[int]:
    """Bit x of mask y is set iff row y has a tree at column x (Python ints are arbitrarily wide)."""
    return [int(row[::-1].replace("#", "1").replace(".", "0"), 2) for row in rows]


def part1_bitset(text: str) -> int:
    masks = row_masks(parse(text))
    squares = 0
    for size in range(1, len(masks)):
        for top in range(len(masks) - size):
            shared = masks[top] & masks[top + size]  # columns with a tree in both rows
            squares += (shared & shared >> size).bit_count()  # ... and again `size` columns further
    return squares


def part1_numpy(text: str) -> int:
    grid = np.array([list(row) for row in parse(text)]) == "#"
    height, width = grid.shape
    squares = 0
    for size in range(1, min(height, width)):
        # top-left, top-right, bottom-left, bottom-right corners of every square of this size
        corners = (
            grid[:-size, :-size] & grid[:-size, size:] & grid[size:, :-size] & grid[size:, size:]
        )
        squares += int(corners.sum())
    return squares


# ---------------------------------------------------------------- part 2


def part2(text: str) -> int:
    rows = parse(text)
    height, width = len(rows), len(rows[0])
    squares = 0
    for y, row in enumerate(rows):
        for x, cell in enumerate(row):
            if cell != "#":
                continue
            # corners P (x, y), P + v (x + dx, y + dy), P + v + w (x + dx - dy, y + dy + dx), P + w (x - dy, y + dx)
            for dx in range(1, width - x):
                for dy in range(min(x, height - 1 - y - dx) + 1):  # keeps all corners inside the grid
                    if (
                        rows[y + dy][x + dx] == "#"
                        and rows[y + dy + dx][x + dx - dy] == "#"
                        and rows[y + dx][x - dy] == "#"
                    ):
                        squares += 1
    return squares


def part2_pairs(text: str) -> int:
    rows = parse(text)
    height = len(rows)
    trees = [(x, y) for y, row in enumerate(rows) for x, cell in enumerate(row) if cell == "#"]
    squares = 0
    for index, (x, y) in enumerate(trees):
        for other_x, other_y in trees[index + 1 :]:  # row-major order: other_y >= y
            dx, dy = other_x - x, other_y - y
            if dx < 1:
                continue  # edge vector not in the quadrant: this square is counted from another edge
            if other_y + dx >= height or x - dy < 0:
                continue  # P + v + w or P + w would leave the grid
            if rows[y + dx][x - dy] == "#" and rows[other_y + dx][other_x - dy] == "#":
                squares += 1
    return squares


def shift(mask: int, offset: int) -> int:
    """Bit x of the result = bit x + offset of mask (negative offsets shift left)."""
    return mask >> offset if offset >= 0 else mask << -offset


def part2_bitset(text: str) -> int:
    masks = row_masks(parse(text))
    height = len(masks)
    squares = 0
    for dx in range(1, height):
        for dy in range(height - dx):
            # bit x of each term: tree at the corresponding corner when P = (x, y)
            for y in range(height - dx - dy):
                corners = (
                    masks[y]
                    & shift(masks[y + dy], dx)
                    & shift(masks[y + dy + dx], dx - dy)
                    & shift(masks[y + dx], -dy)
                )
                squares += corners.bit_count()
    return squares


def part2_numpy(text: str) -> int:
    grid = np.array([list(row) for row in parse(text)]) == "#"
    height, width = grid.shape
    squares = 0
    for dx in range(1, min(height, width)):
        for dy in range(min(height, width) - dx):
            rows, cols = height - dx - dy, width - dx - dy  # positions of P that keep the square inside
            if rows <= 0 or cols <= 0:
                break
            corners = (
                grid[:rows, dy : dy + cols]  # P
                & grid[dy : dy + rows, dy + dx : dy + dx + cols]  # P + v
                & grid[dy + dx : dy + dx + rows, dx : dx + cols]  # P + v + w
                & grid[dx : dx + rows, :cols]  # P + w
            )
            squares += int(corners.sum())
    return squares


SOLUTIONS: dict[str, Callable[[str], int | str]] = {
    "part1": part1,
    "part1_pairs": part1_pairs,
    "part1_bitset": part1_bitset,
    "part1_numpy": part1_numpy,
    "part2": part2,
    "part2_pairs": part2_pairs,
    "part2_bitset": part2_bitset,
    "part2_numpy": part2_numpy,
}
