export interface DayMeta {
  day: number;
  title: string;
  tags: string[];
  summary: string;
}

/** AoC has had 12 puzzles per year since 2025. */
export const TOTAL_DAYS = 12;

export const DAYS: DayMeta[] = [
  {
    day: 1,
    title: "Dusty Shed",
    tags: ["counting", "top-k", "hashing vs. arrays"],
    summary: "The three most and least common IDs: hash map, counting array, Counter or pandas?",
  },
  {
    day: 2,
    title: "Fulminating Farmland",
    tags: ["modular arithmetic", "telescoping sum", "greedy"],
    summary: "A robot hopping along a colour cycle, then a greedy rearrangement that collapses to a one-line formula.",
  },
  {
    day: 3,
    title: "Foggy Forest",
    tags: ["grid", "geometry", "pair enumeration", "bitsets"],
    summary: "Squares with trees on all four corners, then rotated ones: brute force, tree pairs, or shifted row bit masks.",
  },
];

export const pad = (day: number) => String(day).padStart(2, "0");

/** Prefixes a site path with the configured base (needed for GitHub Pages). */
export const url = (path: string) => `${import.meta.env.BASE_URL.replace(/\/$/, "")}/${path.replace(/^\//, "")}`;
