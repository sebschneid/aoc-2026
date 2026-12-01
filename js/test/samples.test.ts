import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { days } from "../src/registry.ts";

const SAMPLES = new URL("../../samples/", import.meta.url);

for (const file of readdirSync(SAMPLES).filter((f) => /^day\d+\.json$/.test(f))) {
  const day = Number(file.slice(3, 5));
  const expected = JSON.parse(readFileSync(new URL(file, SAMPLES), "utf8"));
  const text = readFileSync(new URL(file.replace(".json", ".txt"), SAMPLES), "utf8");
  describe(`day ${day}`, () => {
    for (const [name, solve] of Object.entries(days[day]?.solutions ?? {})) {
      it(name, () => expect(String(solve(text))).toBe(expected[name.split("_")[0]]));
    }
  });
}
