/**
 * Day 3 — Foggy Forest: count grid-aligned squares whose four corners are all trees (`#`).
 *
 * Variants (same name = same algorithm in every language):
 * - `part1`         per tree as top-left corner, try every size and check the other three corners: O(T · N)
 * - `part1_pairs`   per row, every pair of trees fixes the size; one lookup in row + size decides
 * - `part1_bitset`  rows as bit masks: popcount(shared & shared >> size) with shared = row[y] & row[y + size]
 */
import { randInt } from "../rng.ts";
import type { Generator } from "../types.ts";

const TREE = 35; // "#".charCodeAt(0)

interface Grid {
  height: number;
  width: number;
  /** 1 = tree, row-major: cells[y * width + x]. */
  cells: Uint8Array;
}

function parse(input: string): Grid {
  const rows = input.split(/\s+/).filter(Boolean);
  const height = rows.length;
  const width = rows[0].length;
  const cells = new Uint8Array(height * width);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) cells[y * width + x] = rows[y].charCodeAt(x) === TREE ? 1 : 0;
  }
  return { height, width, cells };
}

// ---------------------------------------------------------------- part 1

export function part1(input: string): number {
  const { height, width, cells } = parse(input);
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
  const { height, width, cells } = parse(input);
  let squares = 0;
  const trees = new Int32Array(width); // tree columns of the current row
  for (let top = 0; top < height; top++) {
    let treeCount = 0;
    for (let x = 0; x < width; x++) if (cells[top * width + x]) trees[treeCount++] = x;
    for (let leftIndex = 0; leftIndex < treeCount; leftIndex++) {
      const left = trees[leftIndex];
      for (let rightIndex = leftIndex + 1; rightIndex < treeCount; rightIndex++) {
        const size = trees[rightIndex] - left;
        if (top + size >= height) break; // sorted: every further partner is even wider
        const bottomRow = (top + size) * width;
        if (cells[bottomRow + left] && cells[bottomRow + left + size]) squares++;
      }
    }
  }
  return squares;
}

/** Bits set in a 32-bit word (JS has no popcount built in; Math.clz32 only counts leading zeros). */
function popcount32(word: number): number {
  word -= (word >>> 1) & 0x55555555;
  word = (word & 0x33333333) + ((word >>> 2) & 0x33333333);
  return (Math.imul((word + (word >>> 4)) & 0x0f0f0f0f, 0x01010101) >>> 24);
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

export function part1_bitset(input: string): number {
  const masks = rowMasks(parse(input));
  const words = masks[0].length;
  const shared = new Uint32Array(words);
  let squares = 0;
  for (let size = 1; size < masks.length; size++) {
    const wordShift = size >>> 5;
    const bitShift = size & 31;
    for (let top = 0; top + size < masks.length; top++) {
      const upper = masks[top];
      const lower = masks[top + size];
      for (let word = 0; word < words; word++) shared[word] = upper[word] & lower[word];
      // shared & (shared >> size), word by word; the shift pulls bits in from the next word.
      for (let word = 0; word + wordShift < words; word++) {
        let shifted = shared[word + wordShift] >>> bitShift;
        // `x << 32` is `x << 0` in JS, hence the guard.
        if (bitShift && word + wordShift + 1 < words) shifted |= shared[word + wordShift + 1] << (32 - bitShift);
        squares += popcount32(shared[word] & shifted);
      }
    }
  }
  return squares;
}

export const solutions = { part1, part1_pairs, part1_bitset };

// ---------------------------------------------------------------- input generator

export const generator: Generator = {
  params: [
    { name: "size", label: "grid size", min: 2, max: 3000, value: 141 },
    { name: "density", label: "trees (%)", min: 1, max: 100, value: 7 },
  ],
  note: "Uniformly random trees. Your real input is 141 × 141 with about 7 % trees.",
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

/** Squares kept for the animation; beyond that only the count is reported. */
const TRACE_LIMIT = 100_000;

export interface Day03Trace {
  height: number;
  width: number;
  cells: Uint8Array;
  /** Found squares in scan order (part1_pairs order): flat [top, left, size, …]. */
  squares: Int32Array;
  /** Total squares (may exceed what is stored). */
  total: number;
}

export function trace(input: string): Day03Trace {
  const grid = parse(input);
  const { height, width, cells } = grid;
  const found: number[] = [];
  let total = 0;
  for (let top = 0; top < height; top++) {
    for (let left = 0; left < width; left++) {
      if (!cells[top * width + left]) continue;
      for (let right = left + 1; right < width; right++) {
        const size = right - left;
        if (top + size >= height) break;
        const bottomRow = (top + size) * width;
        if (cells[top * width + right] && cells[bottomRow + left] && cells[bottomRow + right]) {
          if (++total <= TRACE_LIMIT) found.push(top, left, size);
        }
      }
    }
  }
  return { height, width, cells, squares: Int32Array.from(found), total };
}
