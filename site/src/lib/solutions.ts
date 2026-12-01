/**
 * Solution names per language, read from the sources at build time, so the run table
 * lists every variant without maintaining a list by hand.
 */
import { days } from "@aoc/js/registry.ts";

const py = import.meta.glob("../../../python/aoc/day*.py", { query: "?raw", import: "default", eager: true });
const rs = import.meta.glob("../../../rust/src/days/day*.rs", { query: "?raw", import: "default", eager: true });

const source = (files: Record<string, unknown>, file: string) =>
  (Object.entries(files).find(([p]) => p.endsWith(file))?.[1] as string | undefined) ?? "";

export type Lang = "python" | "js" | "rust";

export function solutionNames(day: number): Record<Lang, string[]> {
  const pad = String(day).padStart(2, "0");
  const block = source(py, `day${pad}.py`).split("SOLUTIONS")[1] ?? "";
  return {
    python: [...block.matchAll(/"(part\d\w*)"\s*:/g)].map((m) => m[1]),
    js: Object.keys(days[day]?.solutions ?? {}),
    rust: [...source(rs, `day${pad}.rs`).matchAll(/\("(part\d\w*)",/g)].map((m) => m[1]),
  };
}

/** Union of all names: partN first, then variants shared by more languages, then by name. */
export function allNames(day: number): string[] {
  const perLang = Object.values(solutionNames(day));
  const names = [...new Set(perLang.flat())];
  const langs = (n: string) => perLang.filter((l) => l.includes(n)).length;
  return names.sort(
    (a, b) =>
      a.split("_")[0].localeCompare(b.split("_")[0]) ||
      Number(a.includes("_")) - Number(b.includes("_")) ||
      langs(b) - langs(a) ||
      a.localeCompare(b),
  );
}
