/** Error message for "this language has no variant with that name". */
export const NOT_AVAILABLE = "n/a";

export type Lang = "python" | "js" | "rust";

export interface RunRequest {
  id: number;
  lang: Lang;
  day: number;
  name: string;
  input: string;
}

export type WorkerMessage =
  | { type: "status"; lang: Lang; text: string }
  | { type: "result"; id: number; answer: string; ms: number }
  | { type: "error"; id: number; error: string };
