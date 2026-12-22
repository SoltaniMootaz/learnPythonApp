import { useEffect, useRef, useSyncExternalStore, type ReactNode } from "react";
import { lessons, modules, type Lesson, type Module } from "./content";
import { CourseMap } from "./CourseMap";
import { CourseMenu } from "./CourseNav";
import { LeetCode } from "./LeetCode";
import { LessonPage } from "./LessonPage";
import { Options } from "./Options";
import { dueQuizzes, useProgress, useSaved } from "./progress";
import { Review } from "./Review";
import { SubjectPage } from "./SubjectPage";

const useHash = () =>
  useSyncExternalStore(
    (listener) => {
      addEventListener("hashchange", listener);
      return () => removeEventListener("hashchange", listener);
    },
    () => location.hash.slice(1),
  );

const pages = { leetcode: LeetCode, review: Review, options: Options };

type Route = { tab: string; title: string; page: ReactNode; module?: Module; lesson?: Lesson };

function route(hash: string): Route {
  const lesson = lessons.find(({ id }) => hash === `lesson-${id}`);
  if (lesson) return { tab: "map", title: lesson.title, lesson, module: modules[lesson.module - 1], page: <LessonPage key={lesson.id} lesson={lesson} /> };
  const module = modules.find(({ n }) => hash === `subject-${n}`);
  if (module) return { tab: "map", title: module.title, module, page: <SubjectPage key={module.n} module={module} /> };
  if (hash in pages) {
    const Page = pages[hash as keyof typeof pages];
    return { tab: hash, title: { leetcode: "LeetCode", review: "Review", options: "Options" }[hash]!, page: <Page /> };
  }
  return { tab: "map", title: "", page: <CourseMap /> };
}

export function App() {
  const hash = useHash();
  const progress = useProgress();
  const due = dueQuizzes(progress).length;
  const saved = useSaved();
  const { tab, title, page, module, lesson } = route(hash);
  const main = useRef<HTMLElement>(null);
  const first = useRef(true);

  useEffect(() => {
    document.title = title ? `${title} · Python and AI` : "Python and AI course";
    if (first.current) {
      first.current = false;
      return;
    }
    scrollTo(0, 0);
    main.current?.focus({ preventScroll: true });
  }, [hash, title]);

  useEffect(() => {
    if (progress.theme === "auto") delete document.documentElement.dataset.theme;
    else document.documentElement.dataset.theme = progress.theme;
  }, [progress.theme]);

  const current = (name: string) => (tab === name ? "page" : undefined);
  return (
    <>
      <header className="top">
        <div className="home">
          <a className="brand" href="#map">Python and AI</a>
          <CourseMenu module={module} lesson={lesson} />
        </div>
        <nav aria-label="Main">
          <a href="#map" aria-current={current("map")}>Map</a>
          <a href="#leetcode" aria-current={current("leetcode")}>LeetCode</a>
          <a href="#review" aria-current={current("review")}>
            Review{due > 0 && <span className="badge">{due}<span className="hidden"> due</span></span>}
          </a>
          <a href="#options" aria-current={current("options")}>Options</a>
        </nav>
      </header>
      {!saved && (
        <p className="warning" role="alert">
          This browser isn't saving your progress. Copy it from Options before you close the page.
        </p>
      )}
      <main ref={main} tabIndex={-1}>{page}</main>
    </>
  );
}
