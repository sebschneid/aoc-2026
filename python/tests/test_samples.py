"""All solutions must reproduce the expected answers in samples/dayXX.json."""

import importlib
import json
from pathlib import Path

import pytest

SAMPLES = Path(__file__).resolve().parents[2] / "samples"
CASES = [
    (day_file, name)
    for day_file in sorted(SAMPLES.glob("day*.json"))
    for name in importlib.import_module(f"aoc.{day_file.stem}").SOLUTIONS
]


@pytest.mark.parametrize(("day_file", "name"), CASES, ids=lambda v: getattr(v, "stem", v))
def test_sample(day_file: Path, name: str) -> None:
    expected = json.loads(day_file.read_text())[name.split("_")[0]]
    text = day_file.with_suffix(".txt").read_text()
    solve = importlib.import_module(f"aoc.{day_file.stem}").SOLUTIONS[name]
    assert str(solve(text)) == expected
