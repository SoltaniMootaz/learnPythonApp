import { useSyncExternalStore } from "react";
import type { Job, Reply } from "./worker";

export type CheckResult = { error: string | null; results: { name: string; message: string | null }[] };
type Status = "idle" | "loading" | "ready" | "failed";
type Running = { onOutput: (text: string) => void; finish: (result: string | undefined) => void; fail: (error: Error) => void; timer: number };

const TIME_LIMIT = 10_000;

let worker: Worker | null = null;
let status: Status = "idle";
let ready = Promise.resolve();
let running: Running | null = null;
const listeners = new Set<() => void>();

function setStatus(next: Status) {
  status = next;
  listeners.forEach((listener) => listener());
}

export const useStatus = () =>
  useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => status,
  );

/** Starts Python in the background, once. */
export function warmUp() {
  if (status === "loading" || status === "ready") return;
  setStatus("loading");
  const current = new Worker(new URL("./worker.ts", import.meta.url), { type: "module" });
  worker = current;
  ready = new Promise((resolve, reject) => {
    const failed = (message: string) => {
      current.terminate();
      setStatus("failed");
      const error = new Error(`Python didn't start. Check your connection and run again. (${message})`);
      reject(error);
      end()?.fail(error);
    };
    current.onerror = (event) => failed(event.message || "the worker file didn't load");
    current.onmessage = ({ data }: MessageEvent<Reply>) => {
      if (data.type === "ready") {
        setStatus("ready");
        resolve();
      } else if (data.type === "output") running?.onOutput(data.text);
      else if (data.type === "done") end()?.finish(data.result);
      else failed(data.message);
    };
  });
  ready.catch(() => {}); // Each run reports the error itself.
  current.postMessage({ indexURL: new URL("pyodide/", document.baseURI).href });
}

function end() {
  const job = running;
  running = null;
  if (job) clearTimeout(job.timer);
  return job;
}

/** Python can't be interrupted from outside, so stopping replaces the worker. */
export function stop(reason = "Stopped.") {
  const job = end();
  if (!job) return;
  worker?.terminate();
  setStatus("idle");
  warmUp();
  job.fail(new Error(reason));
}

async function start(job: Job, onOutput: (text: string) => void) {
  warmUp();
  await ready;
  if (running) stop("Stopped, because you ran something else.");
  await ready;
  return new Promise<string | undefined>((finish, fail) => {
    const timer = window.setTimeout(
      () => stop("Stopped after 10 seconds. Look for a loop that never ends."),
      TIME_LIMIT,
    );
    running = { onOutput, finish, fail, timer };
    worker!.postMessage(job);
  });
}

export const run = (code: string, onOutput: (text: string) => void) => start({ code }, onOutput);

export async function check(code: string, tests: string, onOutput: (text: string) => void): Promise<CheckResult> {
  return JSON.parse((await start({ code, tests }, onOutput))!);
}
