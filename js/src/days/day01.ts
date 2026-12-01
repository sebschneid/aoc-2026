/**
 * Day 1 — Dusty Shed: product of the three most (part 1) / least (part 2) common IDs.
 * `part1` uses a counting array (IDs are < 1000) and parses digits by char code;
 * `part1_map` is the idiomatic Map + sort version.
 */

const MAX_ID = 1000;

/**
 * Indices of the three best slots in one pass (no sort). `better(a, b)` says whether
 * count a beats count b; slots with count 0 (IDs that never occur) are skipped.
 */
function best3(counts: ArrayLike<number>, better: (a: number, b: number) => boolean): number[] {
  const best = [-1, -1, -1];
  for (let id = 0; id < counts.length; id++) {
    const c = counts[id];
    if (c === 0 || (best[2] >= 0 && !better(c, counts[best[2]]))) continue;
    best[2] = id;
    // bubble the new entry up: at most 2 swaps
    for (let k = 2; k > 0 && (best[k - 1] < 0 || better(counts[best[k]], counts[best[k - 1]])); k--) {
      [best[k - 1], best[k]] = [best[k], best[k - 1]];
    }
  }
  return best;
}

/** Counting array indexed by ID, parsing digits by char code. */
function countIds(input: string): Uint16Array {
  const counts = new Uint16Array(MAX_ID);
  let id = 0;
  for (let i = 0; i < input.length; i++) {
    const c = input.charCodeAt(i) - 48; // '0' = 48
    if (c >= 0 && c <= 9) id = id * 10 + c;
    else if (input.charCodeAt(i) === 10) {
      counts[id]++;
      id = 0;
    }
  }
  if (id) counts[id]++; // no trailing newline
  return counts;
}

function countMap(input: string): [number, number][] {
  const counts = new Map<number, number>();
  for (const line of input.trim().split("\n")) {
    const id = Number(line);
    counts.set(id, (counts.get(id) ?? 0) + 1);
  }
  return [...counts];
}

const product = (ids: number[]) => ids.reduce((a, b) => a * b, 1);

export function part1(input: string): number {
  return product(best3(countIds(input), (a, b) => a > b));
}

export function part1_map(input: string): number {
  return product(countMap(input).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([id]) => id));
}

export function part2(input: string): number {
  return product(best3(countIds(input), (a, b) => a < b));
}

export function part2_map(input: string): number {
  return product(countMap(input).sort((a, b) => a[1] - b[1]).slice(0, 3).map(([id]) => id));
}

export const solutions = { part1, part1_map, part2, part2_map };

// ---------------------------------------------------------------- visualization

export interface Day01Trace {
  /** IDs in input order (the animation streams them into the histogram). */
  ids: number[];
  /** Distinct IDs, sorted ascending (x-axis of the histogram). */
  distinct: number[];
  maxCount: number;
}

export function trace(input: string): Day01Trace {
  const ids = input.trim().split(/\s+/).map(Number);
  const counts = new Map<number, number>();
  for (const id of ids) counts.set(id, (counts.get(id) ?? 0) + 1);
  return { ids, distinct: [...counts.keys()].sort((a, b) => a - b), maxCount: Math.max(...counts.values()) };
}
