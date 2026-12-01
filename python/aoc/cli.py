"""Native runner: ``uv run aoc <day> [--input PATH] [--only NAME ...] [--bench N]``."""

import argparse
import importlib
import json
import time
from pathlib import Path

REPO = Path(__file__).resolve().parents[2]


def time_runs(fn, text: str, n: int, budget_s: float) -> tuple[str, list[int]]:
    """One warm-up run, then up to ``n`` timed runs within ``budget_s``."""
    t0 = time.perf_counter_ns()
    answer = fn(text)
    first = time.perf_counter_ns() - t0
    times: list[int] = []
    deadline = time.perf_counter() + budget_s
    while len(times) < n and time.perf_counter() < deadline:
        t0 = time.perf_counter_ns()
        fn(text)
        times.append(time.perf_counter_ns() - t0)
    return str(answer), times or [first]


def main() -> None:
    p = argparse.ArgumentParser(prog="aoc")
    p.add_argument("day", type=int)
    p.add_argument("--input", type=Path, help="default: inputs/dayXX.txt")
    p.add_argument("--only", nargs="*", help="solution names, e.g. part1 part1_array")
    p.add_argument("--bench", type=int, default=0, metavar="N", help="timed runs; prints JSON")
    p.add_argument("--budget", type=float, default=10.0, help="seconds per solution when benchmarking")
    args = p.parse_args()

    solutions = importlib.import_module(f"aoc.day{args.day:02d}").SOLUTIONS
    text = (args.input or REPO / "inputs" / f"day{args.day:02d}.txt").read_text()
    names = args.only or list(solutions)

    if not args.bench:
        for name in names:
            answer, (ns,) = time_runs(solutions[name], text, 0, 0)
            print(f"{name:<14} {answer:<20} {ns / 1e6:10.3f} ms")
        return

    runs = []
    for name in names:
        answer, ns = time_runs(solutions[name], text, args.bench, args.budget)
        runs.append({"name": name, "answer": answer, "ns": ns})
    print(json.dumps({"lang": "python", "day": args.day, "runs": runs}))
