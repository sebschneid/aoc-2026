/**
 * Day 3 — Foggy Forest: count squares whose four corners are all trees (`#`).
 *
 * Variants (same name = same algorithm in every language):
 * - `part1`         per tree as top-left corner, try every size and check the other three corners: O(T · N)
 * - `part1_pairs`   per row, every pair of trees fixes the size; one lookup in row + size decides
 * - `part1_bitset`  rows as bit masks: popcount(shared & shared >> size) with shared = row[y] & row[y + size]
 *
 * Part 2 allows rotated squares: corner P, edge vector v = (dx, dy) with dx >= 1, dy >= 0, and
 * w = v turned by 90° = (-dy, dx); corners P, P + v, P + v + w, P + w. Exactly one edge of every square
 * lies in that quadrant, so each square is counted once. Part 1 is the case dy = 0.
 * - `part2`         per tree P, every edge vector that keeps the square inside the grid: O(T · N²)
 * - `part2_pairs`   every pair of trees (P, Q) with Q - P in the quadrant is an edge: O(T²)
 * - `part2_bitset`  per edge vector, AND four shifted row masks
 */
import { randInt } from "../rng.ts";
import type { Generator } from "../types.ts";

const TREE = 35; // "#".charCodeAt(0)

export interface Grid {
  height: number;
  width: number;
  /** 1 = tree, row-major: cells[y * width + x]. */
  cells: Uint8Array;
}

export function parseGrid(input: string): Grid {
  const rows = input.split(/\s+/).filter(Boolean);
  const height = rows.length;
  const width = rows[0].length;
  const cells = new Uint8Array(height * width);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) cells[y * width + x] = rows[y].charCodeAt(x) === TREE ? 1 : 0;
  }
  return { height, width, cells };
}

/** Tree columns of every row, sorted. */
function treeColumns({ height, width, cells }: Grid): Int32Array[] {
  return Array.from({ length: height }, (_, y) => {
    const columns: number[] = [];
    for (let x = 0; x < width; x++) if (cells[y * width + x]) columns.push(x);
    return Int32Array.from(columns);
  });
}

// ---------------------------------------------------------------- bit masks

/** Bits set in a 32-bit word (JS has no popcount built in; Math.clz32 only counts leading zeros). */
function popcount32(word: number): number {
  word -= (word >>> 1) & 0x55555555;
  word = (word & 0x33333333) + ((word >>> 2) & 0x33333333);
  return Math.imul((word + (word >>> 4)) & 0x0f0f0f0f, 0x01010101) >>> 24;
}

/** Each row as Uint32 words: bit x % 32 of word x / 32 set iff tree at column x. */
function rowMasks({ height, width, cells }: Grid): Uint32Array[] {
  const words = Math.ceil(width / 32);
  return Array.from({ length: height }, (_, y) => {
    const mask = new Uint32Array(words);
    for (let x = 0; x < width; x++) if (cells[y * width + x]) mask[x >>> 5] |= 1 << (x & 31);
    return mask;
  });
}

/**
 * Word `word` of the mask shifted so that bit x of the result = bit x + offset of `mask`
 * (offset > 0: `>>`, offset < 0: `<<`). The shift pulls bits in from the neighboring word.
 */
function shiftedWord(mask: Uint32Array, word: number, offset: number): number {
  const wordOffset = Math.floor(offset / 32);
  const bitOffset = offset - wordOffset * 32; // 0 … 31, also for negative offsets
  const source = word + wordOffset;
  const low = source >= 0 && source < mask.length ? mask[source] >>> bitOffset : 0;
  if (!bitOffset) return low; // `x << 32` is `x << 0` in JS, so the high part needs this guard
  const high = source + 1 >= 0 && source + 1 < mask.length ? mask[source + 1] << (32 - bitOffset) : 0;
  return (low | high) >>> 0;
}

// ---------------------------------------------------------------- part 1

export function part1(input: string): number {
  const { height, width, cells } = parseGrid(input);
  let squares = 0;
  for (let top = 0; top < height; top++) {
    for (let left = 0; left < width; left++) {
      const topLeft = top * width + left;
      if (!cells[topLeft]) continue;
      const maxSize = Math.min(height - top, width - left);
      for (let size = 1; size < maxSize; size++) {
        const bottomLeft = topLeft + size * width;
        if (cells[topLeft + size] && cells[bottomLeft] && cells[bottomLeft + size]) squares++;
      }
    }
  }
  return squares;
}

export function part1_pairs(input: string): number {
  const grid = parseGrid(input);
  const { height, width, cells } = grid;
  const rows = treeColumns(grid);
  let squares = 0;
  for (let top = 0; top < height; top++) {
    const trees = rows[top];
    for (let leftIndex = 0; leftIndex < trees.length; leftIndex++) {
      const left = trees[leftIndex];
      for (let rightIndex = leftIndex + 1; rightIndex < trees.length; rightIndex++) {
        const size = trees[rightIndex] - left;
        if (top + size >= height) break; // sorted: every further partner is even wider
        const bottomRow = (top + size) * width;
        if (cells[bottomRow + left] && cells[bottomRow + left + size]) squares++;
      }
    }
  }
  return squares;
}

export function part1_bitset(input: string): number {
  const masks = rowMasks(parseGrid(input));
  const words = masks[0].length;
  const shared = new Uint32Array(words);
  let squares = 0;
  for (let size = 1; size < masks.length; size++) {
    for (let top = 0; top + size < masks.length; top++) {
      const upper = masks[top];
      const lower = masks[top + size];
      for (let word = 0; word < words; word++) shared[word] = upper[word] & lower[word];
      for (let word = 0; word < words; word++) squares += popcount32(shared[word] & shiftedWord(shared, word, size));
    }
  }
  return squares;
}

// ---------------------------------------------------------------- part 2

export function part2(input: string): number {
  const { height, width, cells } = parseGrid(input);
  let squares = 0;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (!cells[y * width + x]) continue;
      // corners P (x, y), P + v (x + dx, y + dy), P + v + w (x + dx - dy, y + dy + dx), P + w (x - dy, y + dx)
      for (let dx = 1; dx < width - x; dx++) {
        const maxDy = Math.min(x, height - 1 - y - dx); // keeps all corners inside the grid
        for (let dy = 0; dy <= maxDy; dy++) {
          if (
            cells[(y + dy) * width + x + dx] &&
            cells[(y + dy + dx) * width + x + dx - dy] &&
            cells[(y + dx) * width + x - dy]
          ) {
            squares++;
          }
        }
      }
    }
  }
  return squares;
}

export function part2_pairs(input: string): number {
  const { height, width, cells } = parseGrid(input);
  const trees: number[] = []; // cell indices, row-major
  for (let index = 0; index < cells.length; index++) if (cells[index]) trees.push(index);
  let squares = 0;
  for (let first = 0; first < trees.length; first++) {
    const x = trees[first] % width;
    const y = (trees[first] - x) / width;
    for (let second = first + 1; second < trees.length; second++) {
      const otherX = trees[second] % width;
      const otherY = (trees[second] - otherX) / width;
      const dx = otherX - x;
      const dy = otherY - y;
      if (dx < 1) continue; // edge vector not in the quadrant: counted from another edge
      if (otherY + dx >= height || x - dy < 0) continue; // P + v + w or P + w would leave the grid
      if (cells[(y + dx) * width + x - dy] && cells[(otherY + dx) * width + otherX - dy]) squares++;
    }
  }
  return squares;
}

export function part2_bitset(input: string): number {
  const masks = rowMasks(parseGrid(input));
  const height = masks.length;
  const words = masks[0].length;
  let squares = 0;
  for (let dx = 1; dx < height; dx++) {
    for (let dy = 0; dx + dy < height; dy++) {
      // bit x of each term: tree at that corner when P = (x, y)
      for (let y = 0; y + dx + dy < height; y++) {
        const p = masks[y];
        const pv = masks[y + dy];
        const pvw = masks[y + dy + dx];
        const pw = masks[y + dx];
        for (let word = 0; word < words; word++) {
          const corners =
            p[word] & shiftedWord(pv, word, dx) & shiftedWord(pvw, word, dx - dy) & shiftedWord(pw, word, -dy);
          squares += popcount32(corners);
        }
      }
    }
  }
  return squares;
}

export const solutions = { part1, part1_pairs, part1_bitset, part2, part2_pairs, part2_bitset };

// ---------------------------------------------------------------- input generator

export const generator: Generator = {
  params: [
    { name: "size", label: "grid size", min: 2, max: 3000, value: 141 },
    { name: "density", label: "trees (%)", min: 1, max: 100, value: 7 },
  ],
  note: "Uniformly random trees. Your real input is 141 × 141 with about 7 % trees. Part 2's slow variants grow with N⁴ or T².",
  generate({ size, density }, rng) {
    const rows: string[] = [];
    for (let y = 0; y < size; y++) {
      let row = "";
      for (let x = 0; x < size; x++) row += randInt(rng, 1, 100) <= density ? "#" : ".";
      rows.push(row);
    }
    return rows.join("\n");
  },
};

// ---------------------------------------------------------------- visualization

/** Steps kept for the animation; beyond that the totals are still counted. */
export const STEP_LIMIT = 250_000;
/** Ints per step record. */
export const STEP = 6;

export type TraceKind = "corners" | "rows" | "vectors";

/**
 * What a variant does, step by step:
 * - kind "corners" (part1, part1_pairs, part2, part2_pairs): one candidate square per step,
 *   record [P, P+v, P+v+w, P+w (cell indices), known (bit k = corner k looked up or given), squaresSoFar]
 * - kind "rows" (part1_bitset): one row pair per step, record [top, size, 0, 0, 0, squaresSoFar]
 * - kind "vectors" (part2_bitset): one edge vector per step, record [dx, dy, 0, 0, 0, squaresSoFar]
 */
export interface Day03Trace extends Grid {
  variant: string;
  kind: TraceKind;
  steps: Int32Array;
  /** Corner cells of the found squares (stride 4, geometric order), in the order found. */
  squares: Int32Array;
  /** Steps and squares counted; equal to the full run only if `complete`. */
  totalSteps: number;
  totalSquares: number;
  /** False if the trace stopped at STEP_LIMIT (huge inputs would freeze the page otherwise). */
  complete: boolean;
}

/** Thrown to leave the nested loops once STEP_LIMIT steps are recorded. */
const STOP = Symbol("stop");

export const TRACE_VARIANTS = ["part1", "part1_pairs", "part1_bitset", "part2", "part2_pairs", "part2_bitset"] as const;

export function trace(input: string, variant: string = "part1_pairs"): Day03Trace {
  const grid = parseGrid(input);
  const { height, width, cells } = grid;
  const steps: number[] = [];
  const found: number[] = [];
  let totalSteps = 0;
  let totalSquares = 0;
  const cell = (x: number, y: number) => y * width + x;

  /** One candidate (geometric corners) whose corners in `checkOrder` are looked up until one fails. */
  const candidate = (x: number, y: number, dx: number, dy: number, known: number, checkOrder: number[]) => {
    const corners = [cell(x, y), cell(x + dx, y + dy), cell(x + dx - dy, y + dy + dx), cell(x - dy, y + dx)];
    let isSquare = true;
    for (const corner of checkOrder) {
      known |= 1 << corner;
      if (!cells[corners[corner]]) {
        isSquare = false;
        break;
      }
    }
    totalSteps++;
    if (isSquare) {
      totalSquares++;
      found.push(...corners);
    }
    steps.push(...corners, known, totalSquares);
    if (totalSteps >= STEP_LIMIT) throw STOP;
  };
  const KNOWN_P = 0b0001;
  const KNOWN_P_PV = 0b0011;

  /** Record one row-pair / edge-vector step for the bitset variants. */
  const bitsetStep = (first: number, second: number) => {
    steps.push(first, second, 0, 0, 0, totalSquares);
    if (++totalSteps >= STEP_LIMIT) throw STOP;
  };
  /** Squares found by one AND of shifted masks (computed cell by cell here, for the drawing). */
  const bitsetSquares = (corners: number[]) => {
    if (corners.every((corner) => cells[corner])) {
      totalSquares++;
      found.push(...corners);
    }
  };

  let complete = true;
  try {
    switch (variant) {
      case "part1":
        for (let y = 0; y < height; y++)
          for (let x = 0; x < width; x++)
            if (cells[cell(x, y)])
              for (let size = 1; size < Math.min(height - y, width - x); size++) candidate(x, y, size, 0, KNOWN_P, [1, 3, 2]);
        break;
      case "part1_pairs": {
        const rows = treeColumns(grid);
        for (let y = 0; y < height; y++) {
          const trees = rows[y];
          for (let leftIndex = 0; leftIndex < trees.length; leftIndex++) {
            for (let rightIndex = leftIndex + 1; rightIndex < trees.length; rightIndex++) {
              const size = trees[rightIndex] - trees[leftIndex];
              if (y + size >= height) break;
              candidate(trees[leftIndex], y, size, 0, KNOWN_P_PV, [3, 2]);
            }
          }
        }
        break;
      }
      case "part2":
        for (let y = 0; y < height; y++)
          for (let x = 0; x < width; x++)
            if (cells[cell(x, y)])
              for (let dx = 1; dx < width - x; dx++)
                for (let dy = 0; dy <= Math.min(x, height - 1 - y - dx); dy++) candidate(x, y, dx, dy, KNOWN_P, [1, 2, 3]);
        break;
      case "part2_pairs": {
        const trees: number[] = [];
        for (let index = 0; index < cells.length; index++) if (cells[index]) trees.push(index);
        for (let first = 0; first < trees.length; first++) {
          const x = trees[first] % width;
          const y = (trees[first] - x) / width;
          for (let second = first + 1; second < trees.length; second++) {
            const dx = (trees[second] % width) - x;
            const dy = Math.floor(trees[second] / width) - y;
            if (dx < 1 || y + dy + dx >= height || x - dy < 0) continue;
            candidate(x, y, dx, dy, KNOWN_P_PV, [3, 2]);
          }
        }
        break;
      }
      case "part1_bitset":
        for (let size = 1; size < height; size++) {
          for (let top = 0; top + size < height; top++) {
            for (let x = 0; x + size < width; x++) {
              bitsetSquares([cell(x, top), cell(x + size, top), cell(x + size, top + size), cell(x, top + size)]);
            }
            bitsetStep(top, size);
          }
        }
        break;
      case "part2_bitset":
        for (let dx = 1; dx < height; dx++) {
          for (let dy = 0; dx + dy < height; dy++) {
            for (let y = 0; y + dx + dy < height; y++) {
              for (let x = dy; x + dx < width; x++) {
                bitsetSquares([cell(x, y), cell(x + dx, y + dy), cell(x + dx - dy, y + dy + dx), cell(x - dy, y + dx)]);
              }
            }
            bitsetStep(dx, dy);
          }
        }
        break;
      default:
        throw new Error(`no trace for ${variant}`);
    }
  } catch (error) {
    if (error !== STOP) throw error;
    complete = false;
  }
  const kind: TraceKind = variant === "part1_bitset" ? "rows" : variant === "part2_bitset" ? "vectors" : "corners";
  return {
    ...grid,
    variant,
    kind,
    steps: Int32Array.from(steps),
    squares: Int32Array.from(found),
    totalSteps,
    totalSquares,
    complete,
  };
}
