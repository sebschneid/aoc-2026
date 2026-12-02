# AoC 2026: three languages + visualizations

Goal: the user learns algorithms and language trade-offs (Python / JS / Rust). Claude writes the code; explanations
and lessons are a first-class deliverable, not an afterthought.

## Rules

- Never commit puzzle inputs or puzzle texts (`inputs/`, `puzzles/` are gitignored). Site samples in `samples/`
  must be **self-made** inputs in the puzzle's format, never copied from the puzzle.
- Never print or read `.aoc-session` (credential). Don't submit answers; the user submits manually.
- Python solutions: stdlib only by default (they run in Pyodide). Third-party variants (e.g. pandas) are allowed
  as extra named variants and need `pyodide.loadPackage` in the worker.
- Solution names: `partN` = straightforward baseline, variants `partN_<approach>`. **Same name = same algorithm in
  every language** (that's what makes the comparison meaningful); language-specific idioms get their own name
  (e.g. `part1_counter` only in Python). Structure: shared helpers (parse/count/select), thin `partN` wrappers.

## Adding day N (pad = 0N)

1. `scripts/fetch.py N` → `inputs/dayNN.txt`, `puzzles/dayNN.md`. Check the input's shape (ranges, ties, edge cases).
2. Write `samples/dayNN.txt` (self-made) + `samples/dayNN.json` (`{"part1": "...", "part2": "..."}`).
3. Solutions: `python/aoc/dayNN.py` (`SOLUTIONS`), `js/src/days/dayNN.ts`, `rust/src/days/dayNN.rs` (`SOLUTIONS`);
   register in `js/src/registry.ts` and `rust/src/days/mod.rs`. The JS module also exports:
   - `trace(input)`: data for the visualization
   - `generator`: params + `generate(params, rng)` producing random inputs in the puzzle format, with
     well-defined answers (avoid ties etc.); scalable well beyond the real input size
4. Tests in all three languages pass; cross-check on generated inputs; `npm run bench -- N` (all must agree).
5. Viz: `site/src/components/viz/DayNNViz.astro`, reusing `viz/player.ts`, `viz/grid.ts`, `PlayerControls`;
   must read `currentInput(N)` and stay usable on large generated inputs.
6. Page: copy `site/src/pages/day/_template.mdx` → `NN.mdx` (fixed section order: problem, input editor, viz,
   algorithm as `<AlgoCards>` with one `<AlgoCard>` per variant (idea, steps, pseudo-code, trade-off; live step table
   where it helps), run panel, code, language notes, benchmarks); entry in `site/src/lib/days.ts`; new insights in
   `site/src/pages/lessons.mdx`. The run table lists variants automatically.
