import { block, inline, modules, type Module } from "./content";
import { CourseNav } from "./CourseNav";
import { bigProject, outlines } from "./plan";
import { lessonProgress, useProgress } from "./progress";

/** One subject: its lessons, what it covers and its mini project. */
export function SubjectPage({ module }: { module: Module }) {
  const progress = useProgress();
  const outline = outlines.get(module.n);
  const before = modules[module.n - 2];
  const after = modules[module.n];
  const open = module.lessons.find((lesson) => !lessonProgress(lesson, progress).complete) ?? module.lessons[0];

  return (
    <div className={`lesson-page ${module.line}`}>
      <aside className="sidebar course-scroll"><CourseNav module={module} /></aside>
      <div className="subject">
      <p className="crumbs"><a href="#map">Map</a> / {outline ? `Subject ${module.n} of 23` : "After subject 23"}</p>
      <h1>{module.title}</h1>
      <p className="goal">{module.goal}.</p>

      {open ? (
        <>
          <a className="button primary" href={`#lesson-${open.id}`}>Open: {open.title}</a>
          <h2>Lessons</h2>
          <ol className="lesson-list">
            {module.lessons.map((lesson) => {
              const { done, total, complete } = lessonProgress(lesson, progress);
              return (
                <li key={lesson.id} className={complete ? "complete" : ""}>
                  <a href={`#lesson-${lesson.id}`}>
                    <strong>{lesson.title}</strong>
                    <span className={complete ? "done" : ""}>{complete ? "Done" : `${done} of ${total} parts`}</span>
                  </a>
                </li>
              );
            })}
          </ol>
        </>
      ) : (
        <p className="notice">The lessons for this stop are not written yet. This is the outline from the plan.</p>
      )}

      {outline ? (
        <>
          <h2>What it covers</h2>
          {outline.intro && <div className="prose" dangerouslySetInnerHTML={{ __html: outline.intro }} />}
          <ul className="topics">
            {outline.topics.map((topic) => <li key={topic} dangerouslySetInnerHTML={inline(topic)} />)}
          </ul>
          {outline.project && (
            <>
              <h2>Mini project</h2>
              <div className="prose" dangerouslySetInnerHTML={{ __html: outline.project }} />
            </>
          )}
        </>
      ) : (
        <div className="prose" dangerouslySetInnerHTML={{ __html: bigProject }} />
      )}
      {module.n === 10 && <div className="prose" dangerouslySetInnerHTML={block("## Next\n\nPart 1 ends here. Practise on the [LeetCode list](#leetcode) before you start FastAPI.")} />}

      <nav className="turn" aria-label="Subjects">
        {before ? <a href={`#subject-${before.n}`}>← {before.title}</a> : <span />}
        {after && <a href={`#subject-${after.n}`}>{after.title} →</a>}
      </nav>
      </div>
    </div>
  );
}
