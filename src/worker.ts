import type { PyodideInterface } from "pyodide";
import harness from "../content/harness.py?raw";

export type Job = { code: string; tests?: string };
export type Reply =
  | { type: "ready" }
  | { type: "failed"; message: string }
  | { type: "output"; text: string }
  | { type: "done"; result: string | undefined };

const send = (reply: Reply) => postMessage(reply);
let python: { run(code: string, emit: (text: string) => void): string | undefined; check(code: string, tests: string, emit: (text: string) => void): string };

async function start(indexURL: string) {
  const { loadPyodide } = (await import(/* @vite-ignore */ `${indexURL}pyodide.mjs`)) as typeof import("pyodide");
  const pyodide: PyodideInterface = await loadPyodide({ indexURL });
  pyodide.FS.writeFile("/home/pyodide/harness.py", harness);
  python = pyodide.pyimport("harness");
}

function runJob({ code, tests }: Job) {
  let buffer = "";
  let last = performance.now();
  const flush = () => {
    if (buffer) send({ type: "output", text: buffer });
    buffer = "";
    last = performance.now();
  };
  // Sent in batches, but often enough that output still shows when the program never ends.
  const emit = (text: string) => {
    buffer += text;
    if (performance.now() - last > 100) flush();
  };
  const result = tests === undefined ? python.run(code, emit) : python.check(code, tests, emit);
  flush();
  send({ type: "done", result });
}

addEventListener("message", async ({ data }: MessageEvent<{ indexURL: string } | Job>) => {
  try {
    if ("indexURL" in data) {
      await start(data.indexURL);
      send({ type: "ready" });
    } else runJob(data);
  } catch (error) {
    send({ type: "failed", message: String(error) });
  }
});
