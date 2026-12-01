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
    day: 0,
    title: "Wall Hopper",
    tags: ["demo", "BFS", "grid"],
    summary: "Self-made warm-up: shortest path through a maze, then remove one wall.",
  },
  {
    day: 1,
    title: "Dusty Shed",
    tags: ["counting", "top-k", "hashing vs. arrays"],
    summary: "The three most and least common IDs: Counter, dict, pandas or a plain counting array?",
  },
];

export const pad = (day: number) => String(day).padStart(2, "0");

/** Prefixes a site path with the configured base (needed for GitHub Pages). */
export const url = (path: string) => `${import.meta.env.BASE_URL.replace(/\/$/, "")}/${path.replace(/^\//, "")}`;
