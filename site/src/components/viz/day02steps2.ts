/** Live tables for the part 2 algorithm cards (see Day02Steps.astro). */
import { COLORS } from "@aoc/js/days/day02.ts";

const BACKWARD = [0, 5, 4, 3, 2, 1]; // r v b g y o
const mod = (a: number, n: number) => ((a % n) + n) % n;
const dist = (cur: number, dest: number) => mod(dest - cur - 1, 6) + 1;
const chip = (i: number) => `<span class="chip c-${COLORS[i]}">${COLORS[i]}</span>`;
const num = (n: number | string) => `<span class="digits">${n}</span>`;
const row = (cells: string[], cls = "") => `<tr class="${cls}">${cells.map((c) => `<td>${c}</td>`).join("")}</tr>`;

function counts(input: string): number[] {
  const c = [0, 0, 0, 0, 0, 0];
  for (const ch of input) {
    const i = COLORS.indexOf(ch);
    if (i >= 0) c[i]++;
  }
  return c;
}

export function renderPart2(root: HTMLElement, variant: string, input: string): void {
  const cnt = counts(input);
  const n = cnt.reduce((a, b) => a + b, 0);
  const rows: string[] = [];
  let foot = "";

  if (variant === "part2") {
    // the first greedy steps: show every remaining option and its distance
    const left = [...cnt];
    let pos = 0;
    let total = 0;
    for (let k = 0; k < Math.min(6, n); k++) {
      const opts = [0, 1, 2, 3, 4, 5].filter((c) => left[c]).sort((a, b) => dist(pos, b) - dist(pos, a));
      const best = opts[0];
      const shown = opts.map((c, i) => `<span class="opt${i ? "" : " best"}">${chip(c)}${dist(pos, c)}</span>`).join("");
      total += dist(pos, best);
      rows.push(row([String(k + 1), chip(pos), shown, `<span class="pick">${COLORS[best]}</span>`, num(total)]));
      left[best]--;
      pos = best;
    }
    foot = n > 6 ? `… ${n - 6} more steps, each checking up to 6 options` : "";
  } else if (variant === "part2_groups") {
    let pos = 0;
    let total = 0;
    for (const c of BACKWARD) {
      if (!cnt[c]) {
        rows.push(row([chip(c), "0", "skipped", "", ""], "absent"));
        continue;
      }
      const d = dist(pos, c);
      total += d + 6 * (cnt[c] - 1);
      rows.push(row([chip(c), String(cnt[c]), `DIST[${COLORS[pos]}, ${COLORS[c]}] = ${num(d)}`, `+ 6 · ${cnt[c] - 1}`, num(total)]));
      pos = c;
    }
  } else {
    let last = 0;
    for (const c of BACKWARD) {
      if (cnt[c]) last = Math.max(last, (6 - c) % 6);
      rows.push(row([chip(c), String(cnt[c]), String((6 - c) % 6), ""], cnt[c] ? "" : "absent"));
    }
    foot = `n = ${n}, last group offset = ${last} → 6 · ${n} − ${last} = ${num(6 * n - last)}`;
  }
  root.querySelector("tbody")!.innerHTML = rows.join("");
  root.querySelector<HTMLElement>("[data-foot]")!.innerHTML = foot;
}
