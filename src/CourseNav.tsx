import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { headings, lines, modules, type Lesson, type Module } from "./content";
import { problems } from "./plan";
import { lessonProgress, moduleComplete, useProgress } from "./progress";

type Props = { module?: Module; lesson?: Lesson };

/** Every subject and its lessons. The subject you are in is open, and the others open in place. */
export function CourseNav({ module, lesson }: Props) {
  const progress = useProgress();
  const [open, setOpen] = useState(() => new Set(module ? [module.n] : []));
  const nav = useRef<HTMLElement>(null);

  // Show where you are, also when that is far down the list.
  useEffect(() => {
    const box = nav.current?.closest<HTMLElement>(".course-scroll");
    const here = nav.current?.querySelector(".current");
    if (box && here) box.scrollTop += here.getBoundingClientRect().top - box.getBoundingClientRect().top - 60;
  }, []);

  const toggle = (n: number) => {
    const next = new Set(open);
    if (!next.delete(n)) next.add(n);
    setOpen(next);
  };

  return (
    <nav className="course" aria-label="All subjects" ref={nav}>
      {lines.map(({ id, name }) => (
        <section key={id} className={id}>
          <h2>{name}</h2>
          <ol>
            {modules.filter(({ line }) => line === id).map((item) => {
              const isOpen = open.has(item.n);
              const state = `${moduleComplete(item, progress) ? "complete" : ""} ${item === module ? "current" : ""}`;
              return (
                <li key={item.n} className={state}>
                  <div className="stop-row">
                    <a href={`#subject-${item.n}`} aria-current={item === module && !lesson ? "page" : undefined}>
                      {item.n < 24 && `${item.n}. `}{item.title}
                    </a>
                    {item.written && (
                      <button aria-expanded={isOpen} aria-label={`Lessons in ${item.title}`} onClick={() => toggle(item.n)}>
                        <span aria-hidden="true">{isOpen ? "−" : "+"}</span>
                      </button>
                    )}
                  </div>
                  {isOpen && (
                    <ul className="nav-lessons">
                      {item.lessons.map((other) => (
                        <li key={other.id}>
                          <a href={`#lesson-${other.id}`} aria-current={other === lesson ? "page" : undefined}>
                            {other.title}
                            {lessonProgress(other, progress).complete && <span className="done">✓<span className="hidden"> done</span></span>}
                          </a>
                          {other === lesson && <Sections lesson={lesson} />}
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              );
            })}
            {id === "python" && (
              <li className={problems.every((problem) => problem.id in progress.solved) ? "complete" : ""}>
                <div className="stop-row"><a href="#leetcode">LeetCode list</a></div>
              </li>
            )}
          </ol>
        </section>
      ))}
    </nav>
  );
}

function Sections({ lesson }: { lesson: Lesson }) {
  const sections = headings(lesson);
  if (sections.length < 2) return null;
  const go = (button: HTMLElement, id: string) => {
    button.closest("dialog")?.close();
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
  };
  return (
    <ul className="nav-sections" aria-label="On this page">
      {sections.map(({ id, text }) => (
        <li key={id}>
          <button onClick={(event) => go(event.currentTarget, id)} dangerouslySetInnerHTML={{ __html: text }} />
        </li>
      ))}
    </ul>
  );
}

/** The same list in a drawer, for phones and for pages with no sidebar. */
export function CourseMenu(props: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (open) dialog.current?.showModal();
  }, [open]);

  return (
    <>
      <button className="menu-button" aria-haspopup="dialog" onClick={() => setOpen(true)}>
        <span aria-hidden="true">☰</span> Subjects
      </button>
      {/* Outside the header, so that the header's styles don't apply to it. */}
      {open && createPortal(
        <dialog
          ref={dialog}
          className="drawer course-scroll"
          aria-label="All subjects"
          onClose={() => setOpen(false)}
          onClick={({ target }) => {
            // A click on a link, or on the backdrop, which counts as the dialog itself.
            if (target === dialog.current || (target as Element).closest("a")) dialog.current?.close();
          }}
        >
          <div className="drawer-body">
            <header>
              <a href="#map">Course map</a>
              <button className="quiet" onClick={() => dialog.current?.close()}>Close</button>
            </header>
            <CourseNav {...props} />
          </div>
        </dialog>,
        document.body,
      )}
    </>
  );
}
