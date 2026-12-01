"""Downloads your puzzle input and puzzle text for a day (both gitignored).

Usage: ``uv run --project python python scripts/fetch.py <day>``

* Needs your AoC ``session`` cookie in ``.aoc-session`` (browser dev tools → Application → Cookies).
* The input is downloaded once and cached; the puzzle text is re-fetched each time, so
  run it again after solving part 1 to get part 2.
* Set ``AOC_USER_AGENT`` to identify yourself (AoC asks automated tools to include contact info).
"""

import html
import os
import re
import sys
import urllib.request
from pathlib import Path

REPO = Path(__file__).resolve().parents[1]
YEAR = 2026


def get(path: str, session: str) -> str:
    req = urllib.request.Request(
        f"https://adventofcode.com/{YEAR}/{path}",
        headers={
            "Cookie": f"session={session}",
            "User-Agent": os.environ.get("AOC_USER_AGENT", "personal aoc-2026 fetch script (urllib)"),
        },
    )
    with urllib.request.urlopen(req) as resp:
        return resp.read().decode()


def to_markdown(page: str) -> str:
    """Rough HTML → Markdown for the puzzle <article> blocks."""
    articles = re.findall(r"<article[^>]*>(.*?)</article>", page, re.S)
    md = "\n\n".join(articles)
    md = re.sub(r"<pre><code>(.*?)</code></pre>", lambda m: f"\n```\n{m[1]}```\n", md, flags=re.S)
    md = re.sub(r"<h2[^>]*>(.*?)</h2>", r"\n## \1\n", md)
    md = re.sub(r"<li>(.*?)</li>", r"- \1\n", md, flags=re.S)
    md = re.sub(r"</?(em|b|strong)[^>]*>", "**", md)
    md = re.sub(r"<code>(.*?)</code>", r"`\1`", md, flags=re.S)
    md = re.sub(r"<p>(.*?)</p>", r"\1\n\n", md, flags=re.S)
    md = re.sub(r"<[^>]+>", "", md)
    return html.unescape(re.sub(r"\n{3,}", "\n\n", md)).strip() + "\n"


def main(day: int) -> None:
    cookie_file = REPO / ".aoc-session"
    if not cookie_file.exists():
        raise SystemExit("Put your AoC session cookie into .aoc-session (gitignored).")
    session = cookie_file.read_text().strip()

    input_path = REPO / "inputs" / f"day{day:02d}.txt"
    if not input_path.exists():
        input_path.parent.mkdir(exist_ok=True)
        input_path.write_text(get(f"day/{day}/input", session))
        print(f"✓ {input_path.relative_to(REPO)}")
    else:
        print(f"· {input_path.relative_to(REPO)} already cached")

    puzzle_path = REPO / "puzzles" / f"day{day:02d}.md"
    puzzle_path.parent.mkdir(exist_ok=True)
    md = to_markdown(get(f"day/{day}", session))
    puzzle_path.write_text(md)
    parts = md.count("--- Part Two ---") + 1
    print(f"✓ {puzzle_path.relative_to(REPO)} (part{'s 1+2' if parts > 1 else ' 1 only'})")


if __name__ == "__main__":
    main(int(sys.argv[1]))
