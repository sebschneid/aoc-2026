/**
 * Day 2 — Fulminating Farmland: total distance of a robot hopping along a repeating
 * `roygbv` strip, always to the next waypoint of the instructed color.
 *
 * Variants (same name = same algorithm in every language):
 * - `part1`       lookup table of all 36 (current, destination) distances
 * - `part1_mod`   distance = (dest - cur - 1) mod 6 + 1 on color indices
 * - `part1_laps`  telescoping sum: index(last) + 6 * (#steps where dest index <= current index)
 *
 * Part 2 rearranges the program greedily (always the instruction that moves furthest):
 * - `part2`         literal greedy simulation with part 1's distance table
 * - `part2_groups`  color groups in backward cycle order (r, v, b, g, y, o): transition + 6 per extra
 * - `part2_laps`    telescoped: 6 * n - backward offset of the last group
 */
import type { Generator } from "../types.ts";

export const COLORS = "roygbv";

/** Color index by char code (-1 = not a color): an array lookup instead of a Map. */
const INDEX = new Int8Array(128).fill(-1);
for (let i = 0; i < COLORS.length; i++) INDEX[COLORS.charCodeAt(i)] = i;

/** JS `%` keeps the sign of the dividend: -1 % 6 === -1. This one doesn't. */
const mod = (a: number, n: number) => ((a % n) + n) % n;

/** Color indices of the program (whitespace ignored). */
function program(input: string): number[] {
  const idx: number[] = [];
  for (let i = 0; i < input.length; i++) {
    const c = INDEX[input.charCodeAt(i)];
    if (c >= 0) idx.push(c);
  }
  return idx;
}

// "ro" -> 1, "rr" -> 6, "vy" -> 3. No tuple keys in JS: a Map compares arrays by reference,
// so the pair becomes a 2-char string (built anew for every step).
const DIST = new Map<string, number>();
for (const c of COLORS) for (const t of COLORS) DIST.set(c + t, mod(COLORS.indexOf(t) - COLORS.indexOf(c) - 1, 6) + 1);

export function part1(input: string): number {
  const prog = input.trim();
  let pos = "r";
  let total = 0;
  for (const next of prog) {
    total += DIST.get(pos + next)!;
    pos = next;
  }
  return total;
}

export function part1_mod(input: string): number {
  let pos = 0;
  let total = 0;
  for (const dest of program(input)) {
    total += mod(dest - pos - 1, 6) + 1;
    pos = dest;
  }
  return total;
}

export function part1_laps(input: string): number {
  let prev = 0;
  let wraps = 0;
  for (const dest of program(input)) {
    if (dest <= prev) wraps++;
    prev = dest;
  }
  return prev + 6 * wraps;
}

// ---------------------------------------------------------------- part 2

/** Backward cycle order from red: same color (6) > previous (5) > ... > next (1). */
const BACKWARD = [0, 5, 4, 3, 2, 1]; // r v b g y o as color indices
/** Backward offset per color index: r=0, o=5, y=4, g=3, b=2, v=1. */
const offset = (c: number) => (6 - c) % 6;
const dist = (cur: number, dest: number) => mod(dest - cur - 1, 6) + 1;

function colorCounts(input: string): number[] {
  const counts = [0, 0, 0, 0, 0, 0];
  for (const c of program(input)) counts[c]++;
  return counts;
}

export function part2(input: string): number {
  const left = colorCounts(input);
  let n = left.reduce((a, b) => a + b, 0);
  let pos = 0;
  let total = 0;
  for (; n > 0; n--) {
    let best = -1;
    for (let c = 0; c < 6; c++) if (left[c] && (best < 0 || dist(pos, c) > dist(pos, best))) best = c;
    total += dist(pos, best);
    left[best]--;
    pos = best;
  }
  return total;
}

export function part2_groups(input: string): number {
  const counts = colorCounts(input);
  let pos = 0;
  let total = 0;
  for (const c of BACKWARD) {
    if (!counts[c]) continue;
    total += dist(pos, c) + 6 * (counts[c] - 1);
    pos = c;
  }
  return total;
}

export function part2_laps(input: string): number {
  let n = 0;
  let last = 0;
  for (const c of program(input)) {
    n++;
    last = Math.max(last, offset(c));
  }
  return 6 * n - last;
}

/** The greedy rearrangement itself (for the visualization): groups in backward order. */
export function rearrange(input: string): string {
  const counts = colorCounts(input);
  return BACKWARD.map((c) => COLORS[c].repeat(counts[c])).join("");
}

export const solutions = { part1, part1_mod, part1_laps, part2, part2_groups, part2_laps };

// ---------------------------------------------------------------- input generator

export const generator: Generator = {
  params: [
    { name: "length", label: "program length", min: 1, max: 1_000_000, value: 1037 },
    { name: "blue", label: "include blue (0/1)", min: 0, max: 1, value: 1 },
  ],
  note: "Uniformly random colors. Your real input happens to contain no blue (b) at all.",
  generate({ length, blue }, rng) {
    const colors = blue ? COLORS : "roygv";
    let out = "";
    for (let i = 0; i < length; i++) out += colors[Math.floor(rng() * colors.length)];
    return out;
  },
};

// ---------------------------------------------------------------- visualization

export interface Day02Trace {
  /** Color index of each instruction. */
  dest: number[];
  /** Absolute strip position after each step (position 0 = the starting red waypoint). */
  pos: number[];
  /** Whether a step wrapped (dest index <= current index): what part1_laps counts. */
  wrap: boolean[];
}

export function trace(input: string): Day02Trace {
  const dest = program(input);
  const pos: number[] = [];
  const wrap: boolean[] = [];
  let p = 0;
  for (const d of dest) {
    const dist = mod(d - (p % 6) - 1, 6) + 1;
    wrap.push(d <= p % 6);
    p += dist;
    pos.push(p);
  }
  return { dest, pos, wrap };
}
