/**
 * Which input the page works on: the committed self-made sample, or the visitor's own
 * puzzle input. The latter lives only in this browser's localStorage — never uploaded.
 */
export type Source = "sample" | "mine";

const EVENT = "aoc:input";
const key = (day: number, what: string) => `aoc2026:day${String(day).padStart(2, "0")}:${what}`;

function load(k: string): string | null {
  try {
    return localStorage.getItem(k);
  } catch {
    return null;
  }
}

function save(k: string, v: string): void {
  try {
    localStorage.setItem(k, v);
  } catch {
    /* private mode etc. — input just isn't remembered */
  }
}

export function getSample(): string {
  return document.querySelector<HTMLElement>("[data-aoc-sample]")?.dataset.aocSample ?? "";
}

export function getSource(day: number): Source {
  return load(key(day, "source")) === "mine" ? "mine" : "sample";
}

export function getMine(day: number): string {
  return load(key(day, "input")) ?? "";
}

export function currentInput(day: number): { source: Source; text: string } {
  const source = getSource(day);
  return { source, text: source === "mine" ? getMine(day) : getSample() };
}

export function setInput(day: number, source: Source, mine?: string): void {
  save(key(day, "source"), source);
  if (mine !== undefined) save(key(day, "input"), mine);
  window.dispatchEvent(new CustomEvent(EVENT));
}

export function onInputChange(cb: () => void): void {
  window.addEventListener(EVENT, cb);
}
