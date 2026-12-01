/** Native runner: `npx tsx js/src/cli.ts <day> [--input PATH] [--only NAME ...] [--bench N] [--budget S]`. */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { days } from "./registry.ts";
import type { Solution } from "./types.ts";

const REPO = fileURLToPath(new URL("../../", import.meta.url));

function timeRuns(fn: Solution, text: string, n: number, budgetS: number): [string, number[]] {
  let t0 = process.hrtime.bigint();
  const answer = String(fn(text));
  const first = Number(process.hrtime.bigint() - t0);
  const times: number[] = [];
  const deadline = performance.now() + budgetS * 1000;
  while (times.length < n && performance.now() < deadline) {
    t0 = process.hrtime.bigint();
    fn(text);
    times.push(Number(process.hrtime.bigint() - t0));
  }
  return [answer, times.length ? times : [first]];
}

function main(): void {
  const args = process.argv.slice(2);
  const flag = (name: string) => args.indexOf(`--${name}`);
  const value = (name: string, dflt: string) => (flag(name) >= 0 ? args[flag(name) + 1] : dflt);

  const day = Number(args[0]);
  const pad = String(day).padStart(2, "0");
  const mod = days[day];
  if (!mod) throw new Error(`day ${day} not registered in registry.ts`);
  const text = readFileSync(value("input", `${REPO}inputs/day${pad}.txt`), "utf8");
  const only = flag("only") >= 0 ? args.slice(flag("only") + 1).filter((a) => !a.startsWith("--")) : [];
  const names = only.length ? only : Object.keys(mod.solutions);
  const bench = Number(value("bench", "0"));
  const budget = Number(value("budget", "10"));

  if (!bench) {
    for (const name of names) {
      const [answer, [ns]] = timeRuns(mod.solutions[name], text, 0, 0);
      console.log(`${name.padEnd(14)} ${answer.padEnd(20)} ${(ns / 1e6).toFixed(3).padStart(10)} ms`);
    }
    return;
  }
  const runs = names.map((name) => {
    const [answer, ns] = timeRuns(mod.solutions[name], text, bench, budget);
    return { name, answer, ns };
  });
  console.log(JSON.stringify({ lang: "js", day, runs }));
}

main();
