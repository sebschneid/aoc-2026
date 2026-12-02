/** Live tables for the part 2 algorithm cards (see Day02Steps.astro). */
import { COLORS } from "@aoc/js/days/day02.ts";

const BACKWARD = [0, 5, 4, 3, 2, 1]; // r v b g y o
const positiveModulo = (value: number, divisor: number) => ((value % divisor) + divisor) % divisor;
const stepDistance = (current: number, destination: number) => positiveModulo(destination - current - 1, 6) + 1;
const backwardOffset = (colorIndex: number) => (6 - colorIndex) % 6;
const chip = (colorIndex: number) => `<span class="chip c-${COLORS[colorIndex]}">${COLORS[colorIndex]}</span>`;
const num = (value: number | string) => `<span class="digits">${value}</span>`;
const row = (cells: string[], cssClass = "") =>
  `<tr class="${cssClass}">${cells.map((cell) => `<td>${cell}</td>`).join("")}</tr>`;

function colorCounts(input: string): number[] {
  const counts = [0, 0, 0, 0, 0, 0];
  for (const char of input) {
    const colorIndex = COLORS.indexOf(char);
    if (colorIndex >= 0) counts[colorIndex]++;
  }
  return counts;
}

export function renderPart2(root: HTMLElement, variant: string, input: string): void {
  const counts = colorCounts(input);
  const instructionCount = counts.reduce((sum, count) => sum + count, 0);
  const rows: string[] = [];
  let foot = "";

  if (variant === "part2") {
    // the first greedy steps: show every remaining option and its distance
    const remaining = [...counts];
    let current = 0;
    let total = 0;
    for (let step = 0; step < Math.min(6, instructionCount); step++) {
      const options = [0, 1, 2, 3, 4, 5]
        .filter((colorIndex) => remaining[colorIndex])
        .sort((optionA, optionB) => stepDistance(current, optionB) - stepDistance(current, optionA));
      const furthest = options[0];
      const shown = options
        .map((option, rank) => `<span class="opt${rank ? "" : " best"}">${chip(option)}${stepDistance(current, option)}</span>`)
        .join("");
      total += stepDistance(current, furthest);
      rows.push(row([String(step + 1), chip(current), shown, `<span class="pick">${COLORS[furthest]}</span>`, num(total)]));
      remaining[furthest]--;
      current = furthest;
    }
    foot = instructionCount > 6 ? `… ${instructionCount - 6} more steps, each checking up to 6 options` : "";
  } else if (variant === "part2_groups") {
    let current = 0;
    let total = 0;
    for (const group of BACKWARD) {
      if (!counts[group]) {
        rows.push(row([chip(group), "0", "skipped", "", ""], "absent"));
        continue;
      }
      const transition = stepDistance(current, group);
      total += transition + 6 * (counts[group] - 1);
      rows.push(
        row([
          chip(group),
          String(counts[group]),
          `DISTANCE[${COLORS[current]}, ${COLORS[group]}] = ${num(transition)}`,
          `+ 6 · ${counts[group] - 1}`,
          num(total),
        ]),
      );
      current = group;
    }
  } else {
    let lastGroupOffset = 0;
    for (const group of BACKWARD) {
      if (counts[group]) lastGroupOffset = Math.max(lastGroupOffset, backwardOffset(group));
      rows.push(row([chip(group), String(counts[group]), String(backwardOffset(group)), ""], counts[group] ? "" : "absent"));
    }
    foot =
      `n = ${instructionCount}, last group offset = ${lastGroupOffset} → ` +
      `6 · ${instructionCount} − ${lastGroupOffset} = ${num(6 * instructionCount - lastGroupOffset)}`;
  }
  root.querySelector("tbody")!.innerHTML = rows.join("");
  root.querySelector<HTMLElement>("[data-foot]")!.innerHTML = foot;
}
