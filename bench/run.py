"""Benchmarks all three languages natively on your real input and writes timings.

Usage: ``npm run bench -- <day> [--runs N] [--budget S]``

* Each language's CLI times its solutions in-process (startup time excluded).
* Answers must agree across languages, otherwise the run aborts.
* Only timings are written to bench/results/dayXX.json — never inputs or answers.
"""

import argparse
import json
import os
import platform
import statistics
import subprocess
from datetime import date
from pathlib import Path

REPO = Path(__file__).resolve().parents[1]
CARGO = os.path.expanduser("~/.cargo/bin/cargo")


def commands(day: int, input_path: Path, runs: int, budget: float) -> dict[str, list[str]]:
    common = [str(day), "--input", str(input_path), "--bench", str(runs), "--budget", str(budget)]
    cargo = CARGO if Path(CARGO).exists() else "cargo"
    return {
        "python": ["uv", "run", "--project", "python", "-q", "aoc", *common],
        "js": ["node", "--import", "tsx", "js/src/cli.ts", *common],
        "rust": [cargo, "run", "--release", "-q", "--manifest-path", "rust/Cargo.toml", "--", *common],
    }


def main() -> None:
    p = argparse.ArgumentParser()
    p.add_argument("day", type=int)
    p.add_argument("--runs", type=int, default=20)
    p.add_argument("--budget", type=float, default=10.0, help="max seconds per solution")
    args = p.parse_args()

    input_path = REPO / "inputs" / f"day{args.day:02d}.txt"
    results: dict[str, dict[str, dict[str, float]]] = {}
    answers: dict[str, dict[str, str]] = {}
    for lang, cmd in commands(args.day, input_path, args.runs, args.budget).items():
        print(f"→ {lang} …", flush=True)
        out = json.loads(subprocess.run(cmd, cwd=REPO, check=True, capture_output=True, text=True).stdout)
        results[lang], answers[lang] = {}, {}
        for run in out["runs"]:
            ms = [ns / 1e6 for ns in run["ns"]]
            results[lang][run["name"]] = {"median_ms": statistics.median(ms), "min_ms": min(ms), "runs": len(ms)}
            answers[lang][run["name"].split("_")[0]] = run["answer"]

    reference = answers["python"]
    for lang, ans in answers.items():
        mismatch = {k for k in reference if k in ans and ans[k] != reference[k]}
        if mismatch:
            raise SystemExit(f"✗ {lang} disagrees with python on {sorted(mismatch)} — not writing results")

    out_path = REPO / "bench" / "results" / f"day{args.day:02d}.json"
    out_path.write_text(json.dumps({
        "day": args.day,
        "date": date.today().isoformat(),
        "machine": f"{platform.system()} {platform.machine()}",
        "results": results,
    }, indent=2) + "\n")
    for lang, sols in results.items():
        for name, r in sols.items():
            print(f"  {lang:<7} {name:<14} {r['median_ms']:10.3f} ms  (n={r['runs']})")
    print(f"✓ all languages agree; wrote {out_path.relative_to(REPO)}")


if __name__ == "__main__":
    main()
