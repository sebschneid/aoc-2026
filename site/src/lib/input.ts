/**
 * The input every component on a day page works on. Three slots per day:
 * - sample: the committed, self-made sample (read-only; editing it creates a custom copy)
 * - custom: free-form or generated input (e.g. much larger than the sample)
 * - mine:   the visitor's own puzzle input
 * custom and mine live only in this browser's localStorage — never uploaded.
 */
export type Source = "sample" | "custom" | "mine";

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
    /* private mode or quota exceeded: the input just isn't remembered */
  }
}

export function getSample(): string {
  return document.querySelector<HTMLElement>("[data-aoc-sample]")?.dataset.aocSample ?? "";
}

export function getText(day: number, source: Source): string {
  return source === "sample" ? getSample() : (load(key(day, source)) ?? "");
}

export function getSource(day: number): Source {
  const s = load(key(day, "source"));
  return s === "custom" || s === "mine" ? s : "sample";
}

export function currentInput(day: number): { source: Source; text: string } {
  const source = getSource(day);
  return { source, text: getText(day, source) };
}

/** Switches the active slot and optionally replaces the text of an editable slot. */
export function setInput(day: number, source: Source, text?: string): void {
  save(key(day, "source"), source);
  if (text !== undefined && source !== "sample") save(key(day, source), text);
  window.dispatchEvent(new CustomEvent(EVENT));
}

export function onInputChange(cb: () => void): void {
  window.addEventListener(EVENT, cb);
}
