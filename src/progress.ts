import { useSyncExternalStore } from "react";
import { languages, lessons, quizzes, type Lesson, type Module } from "./content";

type Answer = { right: boolean; step: number; due: string | null };
export type Theme = "auto" | "light" | "dark";
export type Progress = {
  version: 1;
  passed: Record<string, string>;
  answers: Record<string, Answer>;
  tasks: Record<string, true>;
  drafts: Record<string, string>;
  /** LeetCode problems that are solved, with the date. */
  solved: Record<string, string>;
  notes: Record<string, string>;
  theme: Theme;
  language: string;
};

const KEY = "python-ai-course";
/** Days until a question comes back. After the last one, it is learned. */
const INTERVALS = [1, 3, 7, 14];
const empty: Progress = { version: 1, passed: {}, answers: {}, tasks: {}, drafts: {}, solved: {}, notes: {}, theme: "auto", language: "js" };

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/** Reads saved progress. Returns null when the text isn't progress from this app. */
export function parseProgress(text: string): Progress | null {
  try {
    const data: unknown = JSON.parse(text);
    if (!isObject(data) || data.version !== 1) return null;
    const merged = { ...empty, ...data } as Progress;
    if (![merged.passed, merged.answers, merged.tasks, merged.drafts, merged.solved, merged.notes].every(isObject)) return null;
    if (!["auto", "light", "dark"].includes(merged.theme)) merged.theme = empty.theme;
    if (!(merged.language in languages)) merged.language = empty.language;
    return merged;
  } catch {
    return null;
  }
}

function load(): Progress {
  try {
    return parseProgress(localStorage.getItem(KEY) ?? "") ?? empty;
  } catch {
    return empty;
  }
}

let state = load();
let saved = true;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((listener) => listener());

export function update(change: Partial<Progress>) {
  state = { ...state, ...change };
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
    saved = true;
  } catch {
    saved = false;
  }
  notify();
}

// Another tab saved: use its progress, so that this tab doesn't overwrite it.
addEventListener("storage", (event) => {
  if (event.key === KEY) {
    state = load();
    notify();
  }
});

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
export const useProgress = () => useSyncExternalStore(subscribe, () => state);
export const useSaved = () => useSyncExternalStore(subscribe, () => saved);
export const getProgress = () => state;
export const reset = () => update({ ...empty, theme: state.theme, language: state.language });

/** The local date as YYYY-MM-DD, some days from now. */
export function day(offset = 0) {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function pass(id: string) {
  if (!state.passed[id]) update({ passed: { ...state.passed, [id]: day() } });
}

export function setTask(key: string, done: boolean) {
  const { [key]: _, ...rest } = state.tasks;
  update({ tasks: done ? { ...rest, [key]: true } : rest });
}

export function setSolved(id: string, done: boolean) {
  const { [id]: _, ...rest } = state.solved;
  update({ solved: done ? { ...rest, [id]: day() } : rest });
}

export function setNote(id: string, text: string) {
  const { [id]: _, ...rest } = state.notes;
  update({ notes: text ? { ...rest, [id]: text } : rest });
}

/** An answer in a lesson. A wrong one brings the question back tomorrow. */
export function answerInLesson(id: string, right: boolean) {
  const before = state.answers[id];
  const next: Answer = right
    ? { step: 0, due: null, ...before, right: true }
    : { right: before?.right ?? false, step: 0, due: day(INTERVALS[0]) };
  update({ answers: { ...state.answers, [id]: next } });
}

/** An answer in the review. Each right answer makes the wait longer. */
export function answerInReview(id: string, right: boolean) {
  const before = state.answers[id];
  const step = right ? (before?.step ?? 0) + 1 : 0;
  const wait = INTERVALS[step];
  const due = wait === undefined ? null : day(wait);
  update({ answers: { ...state.answers, [id]: { right: right || (before?.right ?? false), step, due } } });
}

export function dueQuizzes(progress: Progress) {
  const today = day();
  return Object.entries(progress.answers)
    .filter(([id, answer]) => quizzes.has(id) && answer.due && answer.due <= today)
    .map(([id]) => id);
}

/** How many parts of a lesson are done, and how many there are. */
export function lessonProgress(lesson: Lesson, progress: Progress) {
  let done = 0;
  let total = 0;
  const count = (isDone: boolean | undefined) => {
    total += 1;
    if (isDone) done += 1;
  };
  for (const part of lesson.blocks) {
    if (part.kind === "exercise") count(part.id in progress.passed);
    if (part.kind === "quiz") count(progress.answers[part.id]?.right);
    if (part.kind === "tasks") part.items.forEach((_, i) => count(progress.tasks[`${part.id}:${i}`]));
  }
  return { done, total, complete: done === total };
}

export const moduleComplete = (module: Module, progress: Progress) =>
  module.lessons.length > 0 && module.lessons.every((lesson) => lessonProgress(lesson, progress).complete);

export const nextLesson = (progress: Progress) => lessons.find((lesson) => !lessonProgress(lesson, progress).complete);
