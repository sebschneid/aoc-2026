# AoC 2026: three languages + visualizations

Goal: the user learns algorithms and language trade-offs (Python / JS / Rust). Claude writes the code; explanations
and lessons are a first-class deliverable, not an afterthought.

## Rules

- Never commit puzzle inputs or puzzle texts (`inputs/`, `puzzles/` are gitignored). Site samples in `samples/`
  must be **self-made** inputs in the puzzle's format, never copied from the puzzle.
- Never print or read `.aoc-session` (credential). Don't submit answers; the user submits manually.
- Python solutions: stdlib only by default (they run in Pyodide). Third-party variants (e.g. pandas) are allowed
  as extra named variants and need `pyodide.loadPackage` in the worker.
- All three languages expose the same solution names; variants are `<part>_<label>` (e.g. `part2_naive`).

## Adding day N (pad = 0N)

1. `scripts/fetch.py N` → `inputs/dayNN.txt`, `puzzles/dayNN.md`.
2. Write `samples/dayNN.txt` (self-made) + `samples/dayNN.json` (`{"part1": "...", "part2": "..."}`).
3. Solutions: `python/aoc/dayNN.py` (`SOLUTIONS`), `js/src/days/dayNN.ts` (`solutions`, `trace`) + register
   in `js/src/registry.ts`, `rust/src/days/dayNN.rs` (`SOLUTIONS`) + register in `rust/src/days/mod.rs`.
4. Tests in all three languages pass; `npm run bench -- N` (all languages must agree).
5. Viz: `site/src/components/viz/DayNNViz.astro`, reusing `viz/player.ts`, `viz/grid.ts`, `PlayerControls`.
6. Page `site/src/pages/day/NN.mdx` (copy day 00's structure), entry in `site/src/lib/days.ts`,
   new insights in `site/src/pages/lessons.mdx`.
