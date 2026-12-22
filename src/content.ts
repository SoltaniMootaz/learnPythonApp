import { marked, type Token } from "marked";
import course from "../content/course.json";
import { outlines } from "./plan";

export type LineId = "python" | "fastapi" | "ai";

export type Quiz = { kind: "quiz"; id: string; question: string; code?: string; options: { text: string; right: boolean }[]; why: string };
export type Exercise = { kind: "exercise"; id: string; title: string; task: string; starter: string; solution: string; tests: string; hints: string[] };
export type Tasks = { kind: "tasks"; id: string; items: string[] };
export type Block =
  | { kind: "html"; html: string }
  | { kind: "code"; code: string; lang: string }
  | { kind: "run"; code: string; fails: boolean }
  | { kind: "note"; language: string; html: string }
  | Quiz
  | Exercise
  | Tasks;

export type Lesson = { id: string; title: string; module: number; blocks: Block[] };
export type Module = { n: number; line: LineId; title: string; short: string; goal: string; written: boolean; lessons: Lesson[] };

/** Languages that the "Coming from ..." notes can compare Python with. Add notes to the lessons to add one. */
export const languages: Record<string, string> = { js: "JavaScript or TypeScript" };

/** Splits a block into its text and its `--- name` parts. */
function sections(body: string) {
  const parts = body.split(/^--- (\w+)\n/m);
  const named: [string, string][] = [];
  for (let i = 1; i < parts.length; i += 2) named.push([parts[i]!, parts[i + 1]!.replace(/\n$/, "")]);
  const get = (name: string) => named.find(([key]) => key === name)?.[1];
  return { intro: parts[0]!, get, all: (name: string) => named.filter(([key]) => key === name).map(([, value]) => value) };
}

function parseFence(info: string, body: string): Block {
  const [kind = "", name = "", option = ""] = info.split(" ");
  if (kind === "python" && name === "run") return { kind: "run", code: body, fails: option === "error" };
  if (kind === "note") return { kind: "note", language: name, html: marked.parse(body, { async: false }) };
  if (kind === "tasks") {
    return { kind: "tasks", id: name, items: body.split("\n").filter(Boolean).map((line) => line.replace(/^- /, "")) };
  }
  if (kind === "quiz") {
    const { intro, get } = sections(body);
    const options = [...get("options")!.matchAll(/^- \[([ x])\] (.+)$/gm)].map((m) => ({ text: m[2]!, right: m[1] === "x" }));
    return { kind: "quiz", id: name, question: intro.trim(), code: get("code"), options, why: get("why")!.trim() };
  }
  if (kind === "exercise") {
    const { intro, get, all } = sections(body);
    const [first = "", ...rest] = intro.split("\n");
    return {
      kind: "exercise",
      id: name,
      title: first.replace("title: ", ""),
      task: rest.join("\n"),
      starter: get("starter")!,
      solution: get("solution")!,
      tests: get("tests")!,
      hints: all("hint"),
    };
  }
  return { kind: "code", code: body, lang: kind };
}

export const slug = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
/** Gives each section heading an id, for the "On this page" list. */
const withAnchors = (html: string) => html.replace(/<h2>(.*?)<\/h2>/g, (_, text: string) => `<h2 id="${slug(text.replace(/<[^>]+>|&[^;]+;/g, ""))}">${text}</h2>`);

/** The headings of a lesson, as HTML with its id. */
export const headings = (lesson: Lesson) =>
  lesson.blocks.flatMap((b) => (b.kind === "html" ? [...b.html.matchAll(/<h2 id="(.*?)">(.*?)<\/h2>/g)].map(([, id, text]) => ({ id: id!, text: text! })) : []));

function parseLesson(source: string, module: number): Lesson {
  const [, head = "", body = ""] = source.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/) ?? [];
  const field = (name: string) => head.match(new RegExp(`^${name}: "?(.*?)"?$`, "m"))?.[1] ?? "";
  const blocks: Block[] = [];
  let prose: Token[] = [];
  const flush = () => {
    if (prose.some((token) => token.type !== "space")) blocks.push({ kind: "html", html: withAnchors(marked.parser(prose)) });
    prose = [];
  };
  for (const token of marked.lexer(body)) {
    if (token.type === "code") {
      flush();
      blocks.push(parseFence(token.lang ?? "", token.text));
    } else prose.push(token);
  }
  flush();
  return { id: field("id"), title: field("title"), module, blocks };
}

const sources = import.meta.glob<string>("../content/*/*.md", { query: "?raw", import: "default", eager: true });

/** A Windows checkout can turn line ends into CRLF, and the parsers expect LF. */
const read = (path: string) => sources[path]!.replace(/\r\n/g, "\n");

export const modules: Module[] = course.modules.map((m) => {
  const paths = "dir" in m ? Object.keys(sources).filter((path) => path.includes(`/${m.dir}/`)).sort() : [];
  const lessons = paths.map((path) => parseLesson(read(path), m.n));
  return { n: m.n, line: m.line as LineId, title: outlines.get(m.n)?.title ?? m.short, short: m.short, goal: m.goal, written: lessons.length > 0, lessons };
});

export const lines = course.lines as { id: LineId; name: string }[];
export const lessons = modules.flatMap((module) => module.lessons);
export const quizzes = new Map(
  lessons.flatMap((lesson) => lesson.blocks.filter((b) => b.kind === "quiz").map((quiz) => [quiz.id, { quiz, lesson }] as const)),
);

export const inline = (text: string) => ({ __html: marked.parseInline(text, { async: false }) });
export const block = (text: string) => ({ __html: marked.parse(text, { async: false }) });
