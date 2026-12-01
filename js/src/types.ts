/** A solution takes the raw puzzle input and returns the answer. */
export type Solution = (input: string) => number | bigint | string;

export interface DayModule {
  /** Named solutions: "part1", "part2", plus variants like "part2_naive". */
  solutions: Record<string, Solution>;
  /** Optional: step-by-step data for the site's visualization. */
  trace?: (input: string) => unknown;
}
