import { marked } from "marked";
import source from "../context/PLAN.md?raw";

/** What PLAN.md says about one subject. The plan is the only place where this text lives. */
export type Outline = { title: string; intro: string; topics: string[]; project: string };
export type Level = "easy" | "medium" | "hard";
export type Problem = { id: string; title: string; url: string; level: Level };
export type ProblemGroup = { name: string; tip: string; problems: Problem[] };

const plan = source.replace(/\r\n/g, "\n");
const html = (text: string) => marked.parse(text, { async: false });

/** The text under a `## ` heading, up to the next one. */
function part(heading: string) {
  const start = plan.indexOf(`\n## ${heading}\n`);
  if (start < 0) throw new Error(`PLAN.md has no "${heading}" section`);
  const body = plan.slice(start + heading.length + 5);
  const end = body.search(/^## /m);
  return end < 0 ? body : body.slice(0, end);
}

export const outlines = new Map<number, Outline>(
  [...plan.matchAll(/^### (\d+)\. (.+)\n([\s\S]*?)(?=^##)/gm)].map(([, n, title, body]) => {
    const [main = "", project = ""] = body!.split("**Mini project:** ");
    const lines = main.trim().split("\n");
    const topics = lines.filter((line) => line.startsWith("- ")).map((line) => line.slice(2));
    const intro = lines.filter((line) => line && !line.startsWith("- ")).join("\n");
    return [Number(n), { title: title!, intro: html(intro), topics, project: html(project.trim()) }];
  }),
);

export const bigProject = html(part("The big project"));

export const problemGroups: ProblemGroup[] = part("LeetCode list")
  .split(/^### /m)
  .slice(1)
  .map((text) => {
    const [name = "", ...rest] = text.split("\n");
    const problems = [...text.matchAll(/^- \[.\] \[(\d+)\. (.+?)\]\((\S+)\) \((easy|medium|hard)\)$/gm)].map(
      ([, id, title, url, level]) => ({ id: id!, title: title!, url: url!, level: level as Level }),
    );
    return { name, tip: html(rest.find((line) => line.trim() && !line.startsWith("- ")) ?? ""), problems };
  });
export const problems = problemGroups.flatMap((group) => group.problems);
