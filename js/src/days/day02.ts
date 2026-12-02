/**
 * Day 2 — Fulminating Farmland: total distance of a robot hopping along a repeating
 * `roygbv` strip, always to the next waypoint of the instructed color.
 *
 * Variants (same name = same algorithm in every language):
 * - `part1`       lookup table of all 36 (current, destination) distances
 * - `part1_mod`   distance = (destination - current - 1) mod 6 + 1 on color indices
 * - `part1_laps`  telescoping sum: index(last) + 6 * (#steps where destination index <= current index)
 *
 * Part 2 rearranges the program greedily (always the instruction that moves furthest):
 * - `part2`         literal greedy simulation with part 1's distance table
 * - `part2_groups`  color groups in backward cycle order (r, v, b, g, y, o): transition + 6 per extra
 * - `part2_laps`    telescoped: 6 * n - backward offset of the last group
 */
import type { Generator } from "../types.ts";

export const COLORS = "roygbv";
const CYCLE = COLORS.length;
const START_INDEX = 0; // red

/** Color index by char code (-1 = not a color): an array lookup instead of a Map. */
const COLOR_INDEX = new Int8Array(128).fill(-1);
for (let index = 0; index < CYCLE; index++) COLOR_INDEX[COLORS.charCodeAt(index)] = index;

/** JS `%` keeps the sign of the dividend: -1 % 6 === -1. This one doesn't. */
const positiveModulo = (value: number, divisor: number) => ((value % divisor) + divisor) % divisor;

/** Distance to the next waypoint of the destination color: 1 … 6 (same color = full lap). */
const stepDistance = (currentIndex: number, destinationIndex: number) =>
  positiveModulo(destinationIndex - currentIndex - 1, CYCLE) + 1;

/** Color indices of the program (whitespace ignored). */
function programIndices(input: string): number[] {
  const indices: number[] = [];
  for (let charPos = 0; charPos < input.length; charPos++) {
    const colorIndex = COLOR_INDEX[input.charCodeAt(charPos)];
    if (colorIndex >= 0) indices.push(colorIndex);
  }
  return indices;
}

// ---------------------------------------------------------------- part 1

// "ro" -> 1, "rr" -> 6, "vy" -> 3. No tuple keys in JS: a Map compares arrays by reference,
// so the pair becomes a 2-char string (built anew for every step).
const DISTANCE = new Map<string, number>();
for (const current of COLORS) {
  for (const destination of COLORS) {
    DISTANCE.set(current + destination, stepDistance(COLORS.indexOf(current), COLORS.indexOf(destination)));
  }
}

export function part1(input: string): number {
  let current = "r";
  let total = 0;
  for (const destination of input.trim()) {
    total += DISTANCE.get(current + destination)!;
    current = destination;
  }
  return total;
}

export function part1_mod(input: string): number {
  let currentIndex = START_INDEX;
  let total = 0;
  for (const destinationIndex of programIndices(input)) {
    total += stepDistance(currentIndex, destinationIndex);
    currentIndex = destinationIndex;
  }
  return total;
}

export function part1_laps(input: string): number {
  let currentIndex = START_INDEX;
  let wraps = 0;
  for (const destinationIndex of programIndices(input)) {
    if (destinationIndex <= currentIndex) wraps++;
    currentIndex = destinationIndex;
  }
  return currentIndex + CYCLE * wraps;
}

// ---------------------------------------------------------------- part 2

/** Backward cycle order from red: same color (6) > previous (5) > ... > next (1). */
const BACKWARD = [0, 5, 4, 3, 2, 1]; // r v b g y o as color indices
/** Backward offset per color index: r=0, v=1, b=2, g=3, y=4, o=5. */
const backwardOffset = (colorIndex: number) => (CYCLE - colorIndex) % CYCLE;

function colorCounts(input: string): number[] {
  const counts = new Array<number>(CYCLE).fill(0);
  for (const colorIndex of programIndices(input)) counts[colorIndex]++;
  return counts;
}

export function part2(input: string): number {
  const remaining = colorCounts(input);
  const steps = remaining.reduce((sum, count) => sum + count, 0);
  let currentIndex = START_INDEX;
  let total = 0;
  for (let step = 0; step < steps; step++) {
    let furthest = -1;
    for (let colorIndex = 0; colorIndex < CYCLE; colorIndex++) {
      if (!remaining[colorIndex]) continue;
      if (furthest < 0 || stepDistance(currentIndex, colorIndex) > stepDistance(currentIndex, furthest)) {
        furthest = colorIndex;
      }
    }
    total += stepDistance(currentIndex, furthest);
    remaining[furthest]--;
    currentIndex = furthest;
  }
  return total;
}

export function part2_groups(input: string): number {
  const counts = colorCounts(input);
  let currentIndex = START_INDEX;
  let total = 0;
  for (const groupIndex of BACKWARD) {
    if (!counts[groupIndex]) continue;
    total += stepDistance(currentIndex, groupIndex) + CYCLE * (counts[groupIndex] - 1);
    currentIndex = groupIndex;
  }
  return total;
}

export function part2_laps(input: string): number {
  let instructionCount = 0;
  let lastGroupOffset = 0;
  for (const colorIndex of programIndices(input)) {
    instructionCount++;
    lastGroupOffset = Math.max(lastGroupOffset, backwardOffset(colorIndex));
  }
  return CYCLE * instructionCount - lastGroupOffset;
}

/** The greedy rearrangement itself (for the visualization): groups in backward order. */
export function rearrange(input: string): string {
  const counts = colorCounts(input);
  return BACKWARD.map((groupIndex) => COLORS[groupIndex].repeat(counts[groupIndex])).join("");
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
    const palette = blue ? COLORS : "roygv";
    let program = "";
    for (let step = 0; step < length; step++) program += palette[Math.floor(rng() * palette.length)];
    return program;
  },
};

// ---------------------------------------------------------------- visualization

export interface Day02Trace {
  /** Color index of each instruction. */
  destinations: number[];
  /** Absolute strip position after each step (position 0 = the starting red waypoint). */
  positions: number[];
  /** Whether a step wrapped (destination index <= current index): what part1_laps counts. */
  wrapped: boolean[];
}

export function trace(input: string): Day02Trace {
  const destinations = programIndices(input);
  const positions: number[] = [];
  const wrapped: boolean[] = [];
  let position = 0;
  for (const destinationIndex of destinations) {
    const currentIndex = position % CYCLE;
    wrapped.push(destinationIndex <= currentIndex);
    position += stepDistance(currentIndex, destinationIndex);
    positions.push(position);
  }
  return { destinations, positions, wrapped };
}
