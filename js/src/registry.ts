import type { DayModule } from "./types.ts";
import * as day00 from "./days/day00.ts";
import * as day01 from "./days/day01.ts";

/** Register each new day here (static imports work in Node and in Vite). */
export const days: Record<number, DayModule> = {
  0: day00,
  1: day01,
};
