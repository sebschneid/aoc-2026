import type { Lang, RunRequest, WorkerMessage } from "./protocol";

export interface RunResult {
  answer: string;
  ms: number;
}

/** Promise-based wrapper around the solution worker; `stop()` kills a runaway computation. */
export class Runner {
  private worker!: Worker;
  private nextId = 0;
  private pending = new Map<number, { resolve: (r: RunResult) => void; reject: (e: Error) => void }>();

  constructor(private onStatus: (lang: Lang, text: string) => void) {
    this.spawn();
  }

  private spawn(): void {
    this.worker = new Worker(new URL("./worker.ts", import.meta.url), { type: "module" });
    this.worker.onmessage = ({ data }: MessageEvent<WorkerMessage>) => {
      if (data.type === "status") return this.onStatus(data.lang, data.text);
      const p = this.pending.get(data.id);
      this.pending.delete(data.id);
      if (data.type === "result") p?.resolve({ answer: data.answer, ms: data.ms });
      else p?.reject(new Error(data.error));
    };
  }

  run(lang: Lang, day: number, name: string, input: string): Promise<RunResult> {
    const id = this.nextId++;
    const req: RunRequest = { id, lang, day, name, input };
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.worker.postMessage(req);
    });
  }

  /** Terminates the worker (losing loaded runtimes) and starts a fresh one. */
  stop(): void {
    this.worker.terminate();
    for (const p of this.pending.values()) p.reject(new Error("stopped"));
    this.pending.clear();
    this.spawn();
  }
}
