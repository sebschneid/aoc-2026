import type { DayModule } from "./types.ts";
import * as day01 from "./days/day01.ts";
import * as day02 from "./days/day02.ts";
import * as day03 from "./days/day03.ts";

/** Register each new day here (static imports work in Node and in Vite). */
export const days: Record<number, DayModule> = {
  1: day01,
  2: day02,
  3: day03,
};
