/**
 * Day 1 — Dusty Shed: product of the three most (part 1) / least (part 2) common IDs.
 *
 * Variants (same name = same algorithm in every language):
 * - `partN`        Map counting + full sort (the straightforward baseline)
 * - `partN_array`  counting Uint16Array indexed by ID (IDs < 1000) + one-pass top-3 selection
 */
import { randInt, shuffle } from "../rng.ts";
import type { Generator } from "../types.ts";

const MAX_ID = 1000;
const product = (ids: number[]) => ids.reduce((a, b) => a * b, 1);

// ---------------------------------------------------------------- hash map + sort

export function countMap(input: string): Map<number, number> {
  const counts = new Map<number, number>();
  for (const line of input.trim().split(/\s+/)) {
    const id = Number(line);
    counts.set(id, (counts.get(id) ?? 0) + 1);
  }
  return counts;
}

/** Full sort by count, O(d log d), then take three. */
function sort3(counts: Map<number, number>, most: boolean): number[] {
  const sign = most ? -1 : 1;
  return [...counts]
    .sort((a, b) => sign * (a[1] - b[1]))
    .slice(0, 3)
    .map(([id]) => id);
}

export const part1 = (input: string) => product(sort3(countMap(input), true));
export const part2 = (input: string) => product(sort3(countMap(input), false));

// ---------------------------------------------------------------- counting array + selection

/** Counting array indexed by ID; parses digits by char code instead of Number(line). */
function countArray(input: string): Uint16Array {
  const counts = new Uint16Array(MAX_ID);
  let id = 0;
  let inNumber = false;
  for (let i = 0; i < input.length; i++) {
    const digit = input.charCodeAt(i) - 48; // '0' = 48
    if (digit >= 0 && digit <= 9) {
      id = id * 10 + digit;
      inNumber = true;
    } else if (inNumber) {
      counts[id]++;
      id = 0;
      inNumber = false;
    }
  }
  if (inNumber) counts[id]++; // no trailing newline
  return counts;
}

/** Partial selection in one pass, O(d). Slots with count 0 (IDs that never occur) are skipped. */
function select3(counts: Uint16Array, most: boolean): number[] {
  const better = (a: number, b: number) => (most ? a > b : a < b);
  const best: number[] = [];
  for (let id = 0; id < counts.length; id++) {
    if (counts[id] === 0) continue;
    if (best.length === 3 && !better(counts[id], counts[best[2]])) continue;
    if (best.length === 3) best.pop();
    // insert keeping best[] ordered (at most 3 elements)
    let k = best.length;
    while (k > 0 && better(counts[id], counts[best[k - 1]])) k--;
    best.splice(k, 0, id);
  }
  return best;
}

export const part1_array = (input: string) => product(select3(countArray(input), true));
export const part2_array = (input: string) => product(select3(countArray(input), false));

export const solutions = { part1, part1_array, part2, part2_array };

// ---------------------------------------------------------------- input generator

export const generator: Generator = {
  params: [
    { name: "ids", label: "distinct IDs", min: 6, max: 900, value: 500 },
    { name: "avg", label: "avg. count per ID", min: 4, max: 200, value: 4 },
  ],
  note: "Top 3 and bottom 3 counts are made unique, so both answers are well defined.",
  generate({ ids, avg }, rng) {
    const idPool = shuffle(rng, Array.from({ length: 900 }, (_, i) => 100 + i)).slice(0, ids);
    const spread = Math.max(1, Math.round(avg / 2));
    const lo = Math.max(4, avg - spread);
    const hi = avg + spread;
    // middle IDs: random counts in [lo, hi]; top 3: hi+3, hi+2, hi+1; bottom 3: 1, 2, 3
    const counts = idPool.map((_, i) => (i < 3 ? hi + 3 - i : i < 6 ? i - 2 : randInt(rng, lo, hi)));
    const lines = idPool.flatMap((id, i) => Array<number>(counts[i]).fill(id));
    return shuffle(rng, lines).join("\n");
  },
};

// ---------------------------------------------------------------- visualization

export interface Day01Trace {
  /** IDs in input order (the animation streams them into the histogram). */
  ids: number[];
  /** Distinct IDs, sorted ascending (x-axis of the histogram). */
  distinct: number[];
  maxCount: number;
}

export function trace(input: string): Day01Trace {
  const counts = countMap(input);
  return {
    ids: input.trim().split(/\s+/).map(Number),
    distinct: [...counts.keys()].sort((a, b) => a - b),
    maxCount: Math.max(...counts.values()),
  };
}
