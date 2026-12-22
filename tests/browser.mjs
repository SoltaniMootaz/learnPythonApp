// Opens the built app in a browser and checks every exercise. Run `npm run build` first.
// Set CHROME to a browser path to use that one instead of installed Google Chrome.
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { chromium } from "playwright-core";
import { preview } from "vite";

const server = await preview({ preview: { port: 4179 } });
const executablePath = process.env.CHROME;
const browser = await chromium.launch(executablePath ? { executablePath } : { channel: "chrome" });
const url = server.resolvedUrls.local[0];
const errors = [];
const TABS = 4;

/** A tab with its own saved progress. */
async function newTab() {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await context.newPage();
  page.setDefaultTimeout(60_000);
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => message.type() === "error" && errors.push(message.text()));
  return page;
}
const shot = async (page, name) => process.env.SHOTS && page.screenshot({ path: `${process.env.SHOTS}/${name}.png` });

/** Replaces the text of an editor. */
async function type(page, editor, code) {
  await editor.click();
  await page.keyboard.press("ControlOrMeta+a");
  await page.evaluate((text) => {
    const data = new DataTransfer();
    data.setData("text/plain", text);
    document.activeElement.dispatchEvent(new ClipboardEvent("paste", { clipboardData: data, bubbles: true, cancelable: true }));
  }, code);
}

const files = readdirSync("content", { withFileTypes: true })
  .filter((entry) => /^\d/.test(entry.name))
  .flatMap(({ name }) => readdirSync(`content/${name}`).map((file) => `${name}/${file}`));
const counts = { lessons: 0, examples: 0, exercises: 0 };

/** Runs every example of a lesson, and checks every solution. */
async function checkLesson(page, file) {
  const source = readFileSync(`content/${file}`, "utf8").replaceAll("\r\n", "\n");
  const id = source.match(/^id: (.+)$/m)[1];
  await page.goto(`${url}#lesson-${id}`);
  await page.locator("article h1").waitFor();

  const examples = page.locator("article > .card:not(.exercise):not(.quiz)");
  const kinds = [...source.matchAll(/^```python run( error)?$/gm)].map((match) => Boolean(match[1]));
  assert.equal(await examples.count(), kinds.length, `${file}: examples on the page`);
  for (const [i, fails] of kinds.entries()) {
    const card = examples.nth(i);
    await card.getByRole("button", { name: "Run" }).click();
    await card.locator(".output").waitFor();
    await card.getByRole("button", { name: "Run" }).waitFor();
    const problem = await card.locator(".output .error").allInnerTexts();
    assert.equal(problem.length > 0, fails, `${file}: example ${i + 1}: ${problem}`);
    counts.examples += 1;
  }

  const cards = page.locator(".exercise");
  const solutions = [...source.matchAll(/^--- solution\n([\s\S]*?)^--- tests$/gm)].map((match) => match[1]);
  assert.equal(await cards.count(), solutions.length, `${file}: exercises on the page`);
  for (const [i, solution] of solutions.entries()) {
    const card = cards.nth(i);
    await type(page, card.locator(".cm-content"), solution);
    await card.getByRole("button", { name: "Check" }).click();
    await card.locator(".results, .output .error").first().waitFor();
    assert.match(await card.innerText(), /All \d+ tests pass/, `${file}: exercise ${i + 1}`);
    await card.getByText("Passed", { exact: true }).waitFor();
    counts.exercises += 1;
  }
  counts.lessons += 1;
}

/** Takes lessons from the list until it is empty. Reports every problem, not only the first. */
async function checkLessons(queue, problems) {
  const page = await newTab();
  for (let file = queue.shift(); file; file = queue.shift()) {
    await checkLesson(page, file).catch((error) => problems.push(`${file}: ${error.message}`));
  }
}

async function checkApp() {
  const page = await newTab();
  await page.goto(url);
  await page.getByRole("heading", { level: 1 }).waitFor();
  assert.equal(await page.locator(".map .stop").count(), 24, "stops on the map");
  await shot(page, "map");

  await checkLesson(page, "02-core/1-names.md");
  counts.lessons -= 1; // The list of lessons counts it.
  await page.goto(`${url}#lesson-names`);
  const first = page.locator(".card").first();
  await type(page, first.locator(".cm-content"), "while True:\n    print('x')");
  await first.getByRole("button", { name: "Run" }).click();
  await first.getByText("printed too much").waitFor();
  await type(page, first.locator(".cm-content"), "while True:\n    pass");
  await first.getByRole("button", { name: "Run" }).click();
  await first.getByRole("button", { name: "Stop" }).click();
  await first.getByText("Stopped.").waitFor();
  await type(page, first.locator(".cm-content"), "print(6 * 7)");
  await first.getByRole("button", { name: "Run" }).click();
  await first.getByText("42").waitFor();

  await page.reload();
  assert.equal(await page.locator(".exercise .done").count(), 2, "passed exercises are still passed after a reload");
  const quiz = page.locator(".quiz").first();
  await quiz.getByRole("button").first().click();
  await quiz.getByText("Try again").waitFor();
  await page.goto(`${url}#review`);
  await page.getByText("1 question is waiting").waitFor();

  // The list of sections scrolls to its heading.
  await page.goto(`${url}#lesson-names`);
  await page.locator(".sidebar .nav-sections button", { hasText: "Copies" }).click();
  await page.waitForFunction(() => {
    const top = document.getElementById("copies").getBoundingClientRect().top;
    return top > 0 && top < 200;
  });

  // From a lesson, the sidebar opens another subject in place and goes to one of its lessons.
  await page.locator(".sidebar").getByRole("button", { name: "Lessons in Concurrency" }).click();
  await page.locator(".sidebar").getByRole("link", { name: "The GIL, and which tool to choose" }).click();
  await page.getByRole("heading", { level: 1, name: "The GIL, and which tool to choose" }).waitFor();
  const current = page.locator(".sidebar .current > .stop-row");
  assert.match(await current.innerText(), /9\. Concurrency/);
  await page.waitForFunction(() => {
    const { top, bottom } = document.querySelector(".sidebar .current > .stop-row").getBoundingClientRect();
    return top > 60 && bottom < innerHeight;
  });
  await shot(page, "sidebar");

  // On a phone, and on pages with no sidebar, the menu does the same.
  await page.setViewportSize({ width: 360, height: 800 });
  for (const hash of ["lesson-names", "leetcode"]) {
    await page.goto(`${url}#${hash}`);
    await page.getByRole("button", { name: "Subjects" }).click();
    const lefts = await page.getByRole("dialog").locator(".course h2").evaluateAll((all) => all.map((h) => h.getBoundingClientRect().left));
    assert.equal(new Set(lefts).size, 1, "the lines are below each other in the menu");
    await shot(page, `drawer-${hash}`);
    await page.getByRole("dialog").getByRole("link", { name: "7. Type hints" }).click();
    await page.getByRole("heading", { level: 1, name: "Type hints" }).waitFor();
    assert.equal(await page.getByRole("dialog").count(), 0, "the menu closes");
  }
  await page.getByRole("button", { name: "Subjects" }).click();
  await page.keyboard.press("Escape");
  await page.getByRole("dialog").waitFor({ state: "detached" });
  await page.setViewportSize({ width: 1280, height: 900 });

  // Subjects come from PLAN.md.
  await page.goto(`${url}#subject-3`);
  assert.ok((await page.locator(".topics li").count()) >= 9, "topics of subject 3");
  await page.goto(`${url}#subject-15`);
  await page.getByRole("heading", { name: "Mini project" }).waitFor();
  await page.goto(`${url}#subject-24`);
  await page.locator(".prose table").waitFor();

  await page.goto(`${url}#leetcode`);
  assert.equal(await page.locator(".problem").count(), 68, "LeetCode problems");
  await page.getByLabel("Solved: Two Sum", { exact: true }).check();
  await page.getByRole("button", { name: "Note for Two Sum", exact: true }).click();
  await page.locator(".group textarea").fill("use a dict");
  await page.reload();
  await page.getByText("1 of 68 solved").waitFor();
  await page.getByText("use a dict").waitFor();
  await page.getByLabel("Hide solved").check();
  await page.locator(".filters select").selectOption("easy");
  assert.equal(await page.locator(".problem").count(), 14, "easy problems that are not solved");

  await page.goto(`${url}#options`);
  await page.getByLabel("Colours").selectOption("dark");
  assert.equal(await page.evaluate(() => getComputedStyle(document.body).backgroundColor), "rgb(14, 17, 22)");
  await shot(page, "options-dark");
  await page.getByLabel("Colours").selectOption("light");
}

async function checkWidths() {
  const page = await newTab();
  const ids = files.map((file) => readFileSync(`content/${file}`, "utf8").match(/^id: (.+?)\r?$/m)[1]);
  const pages = ["map", "leetcode", "review", "options", "subject-1", "subject-9", "subject-19", "subject-24", ...ids.map((id) => `lesson-${id}`)];
  for (const width of [360, 720, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    for (const hash of pages) {
      await page.goto(`${url}#${hash}`);
      await page.locator("main h1").waitFor();
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      assert.ok(overflow <= 0, `#${hash} is ${overflow}px too wide at ${width}px`);
      if (["map", "leetcode", "subject-9", "subject-24", "lesson-asyncio-basics"].includes(hash)) await shot(page, `${hash}-${width}`);
    }
  }
}

try {
  const problems = [];
  const queue = [...files];
  const report = (name) => (error) => problems.push(`${name}: ${error.message}`);
  await Promise.all([
    ...Array.from({ length: TABS }, () => checkLessons(queue, problems)),
    checkApp().catch(report("app")),
    checkWidths().catch(report("widths")),
  ]);
  assert.deepEqual(problems, []);
  assert.deepEqual(errors, []);
  console.log(`Passed: ${counts.lessons} lessons, ${counts.examples} examples, ${counts.exercises} exercises, the pages, saved progress, and page widths.`);
} finally {
  await browser.close();
  await server.close();
}
