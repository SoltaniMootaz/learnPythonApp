import { useEffect } from "react";
import { inline, languages, lessons, modules, type Block, type Lesson, type Tasks } from "./content";
import { Code } from "./Code";
import { CourseNav } from "./CourseNav";
import { ExerciseCard, RunCard } from "./Runner";
import { lessonProgress, setTask, useProgress } from "./progress";
import { warmUp } from "./python";
import { QuizCard } from "./QuizCard";

export function LessonPage({ lesson }: { lesson: Lesson }) {
  const progress = useProgress();
  const module = modules[lesson.module - 1]!;
  const { done, total, complete } = lessonProgress(lesson, progress);
  const before = lessons[lessons.indexOf(lesson) - 1];
  const next = lessons[lessons.indexOf(lesson) + 1];

  useEffect(() => {
    if (lesson.blocks.some((block) => block.kind === "run" || block.kind === "exercise")) warmUp();
  }, [lesson]);

  return (
    <div className={`lesson-page ${module.line}`}>
      <aside className="sidebar course-scroll"><CourseNav module={module} lesson={lesson} /></aside>
      <article>
        <p className="crumbs">
          <a href="#map">Map</a> / <a href={`#subject-${module.n}`}>{module.title}</a> / Lesson {module.lessons.indexOf(lesson) + 1} of {module.lessons.length}
        </p>
        <h1>{lesson.title}</h1>
        {lesson.blocks.map((block, i) => (
          <BlockView key={i} block={block} language={progress.language} />
        ))}
        <footer>
          <p role="status">
            {complete ? "Lesson done." : `${done} of ${total} parts done. The lesson is done when every exercise passes and every question is answered.`}
          </p>
          {before && <a className="button" href={`#lesson-${before.id}`}>Back<span className="hidden"> to {before.title}</span></a>}{" "}
          <a className={`button ${complete ? "primary" : ""}`} href={next ? `#lesson-${next.id}` : "#leetcode"}>
            {next ? `${next.module === lesson.module ? "Next" : `Next subject, ${modules[next.module - 1]!.short}`}: ${next.title}` : "Next: the LeetCode list"}
          </a>
        </footer>
      </article>
    </div>
  );
}

function BlockView({ block, language }: { block: Block; language: string }) {
  switch (block.kind) {
    case "html":
      return <div className="prose" dangerouslySetInnerHTML={{ __html: block.html }} />;
    case "code":
      return <Code code={block.code} lang={block.lang} copy />;
    case "note":
      return block.language === language ? (
        <aside className="note">
          <h4>Coming from {languages[language]}</h4>
          <div className="prose" dangerouslySetInnerHTML={{ __html: block.html }} />
        </aside>
      ) : null;
    case "run":
      return <RunCard code={block.code} />;
    case "exercise":
      return <ExerciseCard exercise={block} />;
    case "quiz":
      return <QuizCard quiz={block} mode="lesson" />;
    case "tasks":
      return <TaskList tasks={block} />;
  }
}

function TaskList({ tasks }: { tasks: Tasks }) {
  const progress = useProgress();
  return (
    <fieldset className="tasks">
      <legend>On your computer</legend>
      {tasks.items.map((item, i) => {
        const key = `${tasks.id}:${i}`;
        return (
          <label key={key}>
            <input id={key} type="checkbox" checked={key in progress.tasks} onChange={(event) => setTask(key, event.target.checked)} />
            <span dangerouslySetInnerHTML={inline(item)} />
          </label>
        );
      })}
    </fieldset>
  );
}
