/** A solution takes the raw puzzle input and returns the answer. */
export type Solution = (input: string) => number | bigint | string;

/** A numeric knob of an input generator (rendered as a slider + number field). */
export interface GeneratorParam {
  name: string;
  label: string;
  min: number;
  max: number;
  step?: number;
  value: number;
}

/** Produces random inputs in the puzzle's format, e.g. to test with much larger inputs. */
export interface Generator {
  params: GeneratorParam[];
  /** Shown under the generator, e.g. which guarantees the generated input has. */
  note?: string;
  generate(params: Record<string, number>, rng: () => number): string;
}

export interface DayModule {
  /**
   * Named solutions: "part1", "part2", plus variants "partN_<approach>".
   * The same name must mean the same algorithm in every language.
   */
  solutions: Record<string, Solution>;
  /** Step-by-step data for the site's visualization. */
  trace?: (input: string) => unknown;
  /** Random input generator for the site's input editor. */
  generator?: Generator;
}
