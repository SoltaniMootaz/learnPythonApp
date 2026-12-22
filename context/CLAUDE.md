# Python and AI course

A web app that teaches Python, FastAPI and AI tools to one learner, who is an experienced software engineer and knows some Python.

- `PLAN.md` lists the 23 subjects, the LeetCode problems and the projects. It is the source of truth for content.
- `HANDOFF.md` explains the decisions so far, the state of the code and what to do next. Read both before the first change.

## Commands

```bash
npm install
npm run dev             # start the app
npm run build           # type check and build into dist/
npm run check-content   # test every lesson; needs uv, or run scripts/check_content.py with Python 3.14
npm test                # test the built app in Chrome; run the build first
```

`npm test` uses installed Google Chrome. Set the `CHROME` environment variable to the path of another Chromium browser.

## How the app works

- React, TypeScript and Vite, with no server. Progress is saved in the browser's `localStorage`.
- `context/PLAN.md` is part of the app. Keep its heading and list format when you edit it.
- asyncio works on the page, because `content/harness.py` replaces `asyncio.run`. Threads, processes and sockets don't.
- Python runs in the browser with Pyodide (Python 3.14) in a Web Worker. Stopping a run replaces the worker.
- `vite.config.ts` copies Pyodide from `node_modules` to `public/pyodide`. Don't edit or commit that folder.

| File | Purpose |
| --- | --- |
| `content/course.json` | The lines and modules on the course map |
| `content/<module>/<n>-<name>.md` | One lesson per file |
| `content/harness.py` | Runs the learner's code and its tests, in the browser and in `check-content` |
| `src/content.ts` | Turns lesson Markdown into blocks |
| `src/plan.ts` | Reads the subjects, mini projects, LeetCode list and big project from `context/PLAN.md` |
| `src/progress.ts` | Saved progress, and when review questions come back |
| `src/python.ts`, `src/worker.ts` | Loading Python, running code, time limit |

## Lesson format

A lesson starts with `id` and `title` between `---` lines. Block ids are unique across the course and never change, because saved progress uses them. These code fences are special:

| Fence | What it makes | Parts, each after a `--- name` line |
| --- | --- | --- |
| `python run` | An example to edit and run | |
| `python run error` | The same, for an example that must end with an error | |
| `note js` | A comparison with JavaScript or TypeScript | |
| `tasks <id>` | A checklist for work on the learner's computer | |
| `quiz <id>` | A question with one right answer | `code` (optional), `options`, `why` |
| `exercise <id>` | Code checked by tests; the first line is `title: ...` | `starter`, `hint` (repeat for more), `solution`, `tests` |

Tests are functions named `test_*`. The docstring is the name the learner sees. Use `eq(got, want)`, `ok(condition, message)` and `raises(error, action)`.

See `content/02-core/1-names.md` for a complete example.

## Writing lessons

- Cover every point that `PLAN.md` lists for the subject, precisely and in detail. Don't add time estimates.
- Skip what any experienced engineer knows. Spend the words on what is different in Python and on the mistakes people make.
- Show the behaviour in a short runnable example before explaining it.
- Write plain, direct English in short sentences.
- Python subjects have no projects. The learner practises them on the LeetCode list.
- Each AI subject from 15 to 22 ends with the brief for a standalone mini project: the goal, the requirements and how to check it. Never write its solution in this repository.
- Code that needs sockets, threads, processes or packages can't run in Pyodide. Show it as a normal code block, with the commands to run it locally.

These libraries change quickly. Before you write about FastAPI, Pydantic, MCP, LangChain, LangGraph, Qdrant or a model API, read the current official documentation. Install the current version and run every example. Name the version in the lesson. Known traps:

- MCP Python SDK 2 renamed `FastMCP` to `MCPServer`.
- LangGraph's `create_react_agent` is deprecated. Use LangChain's `create_agent`.
- uv 0.14 creates a `src/` package by default, not a `main.py`.

## Before you say something is done

- After a content change, run `npm run check-content`. It proves that solutions pass, starters fail, and quiz answers match what the code prints.
- After a code change, run `npm run build` and `npm test`.
- If you can't run a check, say so.

## Working with the learner

- Ask before you push, publish, deploy or add a paid service.
- When the learner is solving a LeetCode problem or building a project, help them do it: ask what they tried, give one hint at a time, and review their code. Write the solution only if they ask for it.
- Keep API keys in environment variables, never in code or lessons.
