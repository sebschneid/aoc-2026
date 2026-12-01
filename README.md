# Advent of Code 2026: Python · JavaScript · Rust

Every puzzle solved in three languages, with an animated, interactive walkthrough, all three languages running
in the browser (JS native, Python via Pyodide, Rust via WebAssembly), and native benchmarks.

## Setup

```sh
npm install                      # JS + site dependencies
uv sync --project python         # Python env
rustup target add wasm32-unknown-unknown
```

## Daily workflow

```sh
uv run --project python python scripts/fetch.py 1   # input + puzzle text (needs .aoc-session)
uv run --project python aoc 1                       # run Python solutions
npx tsx js/src/cli.ts 1                             # run JS solutions
cargo run --release --manifest-path rust/Cargo.toml -- 1
npm run bench -- 1                                  # native benchmark → bench/results/day01.json
npm run dev                                         # site on localhost:4321
```

Tests (samples only, also in CI): `uv run --project python pytest python/tests`, `npm test`,
`cargo test --manifest-path rust/Cargo.toml`.

See `site/src/pages/under-the-hood.mdx` for how the browser runtimes work, and `CLAUDE.md` for the checklist for adding a day.

Puzzle inputs and texts are not committed (`inputs/`, `puzzles/` are gitignored), as requested by Advent of Code.
