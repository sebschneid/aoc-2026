/**
 * Runs solutions off the main thread so long computations don't freeze the page.
 *
 * - JS:     imported directly from js/src (bundled by Vite).
 * - Python: CPython compiled to WASM (Pyodide), loaded lazily from the CDN; our .py
 *           files are bundled as strings and written into Pyodide's virtual filesystem.
 * - Rust:   rust/ compiled to a .wasm module with a hand-written ABI (see rust/src/wasm.rs).
 */
import { days } from "@aoc/js/registry.ts";
import { NOT_AVAILABLE, type Lang, type RunRequest, type WorkerMessage } from "./protocol";

const PYODIDE_URL = "https://cdn.jsdelivr.net/pyodide/v314.0.8/full/";

const pySources = import.meta.glob("../../../python/aoc/day*.py", {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;
// Empty if `npm run build:wasm` hasn't produced the module — Rust then reports an error.
const wasmUrls = import.meta.glob("../generated/aoc.wasm", {
  query: "?url",
  import: "default",
  eager: true,
}) as Record<string, string>;

const post = (msg: WorkerMessage) => self.postMessage(msg);
const status = (lang: Lang, text: string) => post({ type: "status", lang, text });

// ------------------------------------------------------------------ Python (Pyodide)

type PyRun = (day: number, name: string, input: string) => { toJs(): [string, number]; destroy(): void };
interface PyRuntime {
  run: PyRun;
  loadPackagesFromImports(code: string): Promise<unknown>;
}
let python: Promise<PyRuntime> | undefined;
const pyPackagesLoaded = new Set<number>();

const PY_HELPER = `
import importlib, sys, time
sys.path.insert(0, "/home/pyodide")

def _aoc_run(day, name, text):
    mod = importlib.import_module(f"aoc.day{day:02d}")
    if name not in mod.SOLUTIONS:
        return "__n/a__", 0
    t0 = time.perf_counter_ns()
    answer = mod.SOLUTIONS[name](text)
    return str(answer), (time.perf_counter_ns() - t0) / 1e6
`;

async function loadPython(): Promise<PyRuntime> {
  status("python", "loading Pyodide (~10 MB, cached after the first time)…");
  const { loadPyodide } = await import(/* @vite-ignore */ `${PYODIDE_URL}pyodide.mjs`);
  const py = await loadPyodide({ indexURL: PYODIDE_URL });
  py.FS.mkdirTree("/home/pyodide/aoc");
  py.FS.writeFile("/home/pyodide/aoc/__init__.py", "");
  for (const [path, src] of Object.entries(pySources)) {
    py.FS.writeFile(`/home/pyodide/aoc/${path.split("/").pop()}`, src);
  }
  py.runPython(PY_HELPER);
  status("python", `ready (Python ${py.version})`);
  return { run: py.globals.get("_aoc_run"), loadPackagesFromImports: (code) => py.loadPackagesFromImports(code) };
}

async function runPython(day: number, name: string, input: string): Promise<[string, number]> {
  python ??= loadPython();
  const py = await python;
  if (!pyPackagesLoaded.has(day)) {
    // Third-party imports (e.g. pandas) must be downloaded into Pyodide first; it scans the source for them.
    const src = Object.entries(pySources).find(([p]) => p.endsWith(`day${String(day).padStart(2, "0")}.py`))?.[1] ?? "";
    status("python", "loading packages imported by this day (e.g. pandas, several MB)…");
    await py.loadPackagesFromImports(src);
    pyPackagesLoaded.add(day);
    status("python", "ready");
  }
  const result = py.run(day, name, input);
  const [answer, ms] = result.toJs(); // Python tuple → JS array
  result.destroy(); // free the PyProxy, otherwise it leaks in the WASM heap
  if (answer === "__n/a__") throw new Error(NOT_AVAILABLE);
  return [answer, ms];
}

// ------------------------------------------------------------------ Rust (WASM)

interface RustExports {
  memory: WebAssembly.Memory;
  alloc(len: number): number;
  dealloc(ptr: number, len: number): void;
  solve(day: number, namePtr: number, nameLen: number, inputPtr: number, inputLen: number): bigint;
}
let rust: Promise<RustExports> | undefined;

async function loadRust(): Promise<RustExports> {
  const url = Object.values(wasmUrls)[0];
  if (!url) throw new Error("Rust WASM module not built — run `npm run build:wasm`");
  status("rust", "loading WASM module…");
  const { instance } = await WebAssembly.instantiateStreaming(fetch(url), {});
  status("rust", "ready");
  return instance.exports as unknown as RustExports;
}

async function runRust(day: number, name: string, input: string): Promise<[string, number]> {
  rust ??= loadRust();
  const wasm = await rust;
  // Copy a string into WASM memory. Re-read memory.buffer after alloc: it may have grown.
  const put = (s: string): [number, number] => {
    const bytes = new TextEncoder().encode(s);
    const ptr = wasm.alloc(bytes.length);
    new Uint8Array(wasm.memory.buffer, ptr, bytes.length).set(bytes);
    return [ptr, bytes.length];
  };
  const [namePtr, nameLen] = put(name);
  const [inputPtr, inputLen] = put(input);
  const t0 = performance.now();
  const packed = wasm.solve(day, namePtr, nameLen, inputPtr, inputLen); // i64 → BigInt
  const ms = performance.now() - t0;
  const [outPtr, outLen] = [Number(packed >> 32n), Number(packed & 0xffffffffn)];
  const answer = new TextDecoder().decode(new Uint8Array(wasm.memory.buffer, outPtr, outLen));
  wasm.dealloc(namePtr, nameLen);
  wasm.dealloc(inputPtr, inputLen);
  wasm.dealloc(outPtr, outLen);
  if (answer.startsWith("ERROR: no solution")) throw new Error(NOT_AVAILABLE);
  if (answer.startsWith("ERROR:")) throw new Error(answer);
  return [answer, ms];
}

// ------------------------------------------------------------------ JS

async function runJs(day: number, name: string, input: string): Promise<[string, number]> {
  const solve = days[day]?.solutions[name];
  if (!solve) throw new Error(NOT_AVAILABLE);
  const t0 = performance.now();
  const answer = String(solve(input));
  return [answer, performance.now() - t0];
}

// ------------------------------------------------------------------ dispatch

const RUNNERS = { python: runPython, js: runJs, rust: runRust };

self.onmessage = async ({ data }: MessageEvent<RunRequest>) => {
  try {
    const [answer, ms] = await RUNNERS[data.lang](data.day, data.name, data.input);
    post({ type: "result", id: data.id, answer, ms });
  } catch (err) {
    post({ type: "error", id: data.id, error: err instanceof Error ? err.message : String(err) });
  }
};
