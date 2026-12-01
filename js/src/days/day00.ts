/**
 * Day 0 — Wall Hopper (self-made demo puzzle, not an AoC puzzle).
 * Part 1: shortest path S → E. Part 2: shortest path if one interior wall may be removed.
 *
 * Flat grid in a Uint8Array (1 = open); neighbours are i ± 1, i ± w.
 * Typed arrays avoid the boxed-number overhead of plain JS arrays.
 */

export interface Maze {
  open: Uint8Array;
  w: number;
  h: number;
  start: number;
  end: number;
}

export function parse(input: string): Maze {
  const lines = input.trim().split("\n").map((l) => l.trimEnd());
  const w = lines[0].length;
  const flat = lines.join("");
  const open = new Uint8Array(flat.length);
  for (let i = 0; i < flat.length; i++) open[i] = flat[i] === "#" ? 0 : 1;
  return { open, w, h: lines.length, start: flat.indexOf("S"), end: flat.indexOf("E") };
}

/** BFS distances from src (-1 = unreachable). Optionally records visit order for the viz. */
export function bfs(open: Uint8Array, w: number, src: number, order?: number[]): Int32Array {
  const dist = new Int32Array(open.length).fill(-1);
  // No built-in deque in JS: a preallocated array + head pointer is the fast queue.
  const queue = new Int32Array(open.length);
  let head = 0;
  let tail = 0;
  dist[src] = 0;
  queue[tail++] = src;
  while (head < tail) {
    const cell = queue[head++];
    order?.push(cell);
    const d = dist[cell] + 1;
    for (const n of [cell - 1, cell + 1, cell - w, cell + w]) {
      if (open[n] && dist[n] < 0) {
        dist[n] = d;
        queue[tail++] = n;
      }
    }
  }
  return dist;
}

function interiorWalls({ open, w, h }: Maze): number[] {
  const walls: number[] = [];
  for (let y = 1; y < h - 1; y++)
    for (let x = 1; x < w - 1; x++) if (!open[y * w + x]) walls.push(y * w + x);
  return walls;
}

export function part1(input: string): number {
  const m = parse(input);
  return bfs(m.open, m.w, m.start)[m.end];
}

export function part2_naive(input: string): number {
  const m = parse(input);
  const base = bfs(m.open, m.w, m.start)[m.end];
  let best = base >= 0 ? base : Infinity;
  for (const wall of interiorWalls(m)) {
    m.open[wall] = 1;
    const d = bfs(m.open, m.w, m.start)[m.end];
    m.open[wall] = 0;
    if (d >= 0 && d < best) best = d;
  }
  return best;
}

/** Best wall to remove: returns [length, wall, cell before, cell after]. */
function bestHop(m: Maze, dS: Int32Array, dE: Int32Array): [number, number, number, number] {
  let best: [number, number, number, number] = [dS[m.end] >= 0 ? dS[m.end] : Infinity, -1, -1, -1];
  for (const wall of interiorWalls(m)) {
    let a = -1;
    let b = -1;
    for (const n of [wall - 1, wall + 1, wall - m.w, wall + m.w]) {
      if (dS[n] >= 0 && (a < 0 || dS[n] < dS[a])) a = n;
      if (dE[n] >= 0 && (b < 0 || dE[n] < dE[b])) b = n;
    }
    if (a >= 0 && b >= 0 && dS[a] + 2 + dE[b] < best[0]) best = [dS[a] + 2 + dE[b], wall, a, b];
  }
  return best;
}

export function part2(input: string): number {
  const m = parse(input);
  return bestHop(m, bfs(m.open, m.w, m.start), bfs(m.open, m.w, m.end))[0];
}

export const solutions = { part1, part2, part2_naive };

// ---------------------------------------------------------------- visualization

export interface Day00Trace {
  w: number;
  h: number;
  open: Uint8Array;
  start: number;
  end: number;
  /** BFS visit order from S, with distances. */
  order: number[];
  dist: Int32Array;
  /** Part 1 shortest path (S → E), empty if unreachable. */
  path: number[];
  /** Part 2: removed wall and resulting path. */
  hopWall: number;
  hopPath: number[];
}

/** Walk downhill on a distance field from `from` back to distance 0. */
function walkBack(open: Uint8Array, w: number, dist: Int32Array, from: number): number[] {
  if (dist[from] < 0) return [];
  const path = [from];
  let cell = from;
  while (dist[cell] > 0) {
    cell = [cell - 1, cell + 1, cell - w, cell + w].find((n) => open[n] && dist[n] === dist[cell] - 1)!;
    path.push(cell);
  }
  return path;
}

export function trace(input: string): Day00Trace {
  const m = parse(input);
  const order: number[] = [];
  const dS = bfs(m.open, m.w, m.start, order);
  const dE = bfs(m.open, m.w, m.end);
  const [, wall, a, b] = bestHop(m, dS, dE);
  const hopPath =
    wall < 0 ? [] : [...walkBack(m.open, m.w, dS, a).reverse(), wall, ...walkBack(m.open, m.w, dE, b)];
  return {
    ...m,
    order,
    dist: dS,
    path: walkBack(m.open, m.w, dS, m.end).reverse(),
    hopWall: wall,
    hopPath,
  };
}
