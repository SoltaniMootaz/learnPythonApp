import { lessons, lines, modules, type LineId } from "./content";
import { problems } from "./plan";
import { lessonProgress, moduleComplete, nextLesson, useProgress, type Progress } from "./progress";

const COLUMNS = 6;
const X = 176;
const Y = 128;
const TURN = 62;
const HEIGHT = 40 + (Math.ceil(modules.length / COLUMNS) - 1) * Y + 84;

/** The route runs left to right, then back, six stations to a row. */
function position(index: number) {
  const row = Math.floor(index / COLUMNS);
  const column = index % COLUMNS;
  return { x: 110 + (row % 2 ? COLUMNS - 1 - column : column) * X, y: 40 + row * Y };
}

/** 1 when a row runs to the right, -1 when it runs to the left. */
const direction = (index: number) => (Math.floor(index / COLUMNS) % 2 ? -1 : 1);

/** A straight line, or a turn with 45-degree corners at the end of a row. */
function track(from: number) {
  const a = position(from);
  const b = position(from + 1);
  if (a.y === b.y) return `M${a.x} ${a.y}H${b.x}`;
  const out = direction(from);
  const side = a.x + out * TURN;
  return `M${a.x} ${a.y}H${side - out * 28}L${side} ${a.y + 28}V${b.y - 28}L${side - out * 28} ${b.y}H${b.x}`;
}

/** Labels are centred, except where the track turns down beside one. That label ends before the track. */
function label(index: number) {
  const { x } = position(index);
  const turns = index % COLUMNS === COLUMNS - 1 && index < modules.length - 1;
  if (!turns) return { x, textAnchor: "middle" } as const;
  const out = direction(index);
  return { x: x + out * (TURN - 18), textAnchor: out > 0 ? "end" : "start" } as const;
}

export function CourseMap() {
  const progress = useProgress();
  const next = nextLesson(progress);
  const started = [progress.passed, progress.answers, progress.tasks].some((part) => Object.keys(part).length > 0);
  const done = lessons.filter((lesson) => lessonProgress(lesson, progress).complete).length;

  return (
    <div className="map-page">
      <div className="intro">
        <h1>From Python to AI agents</h1>
        <p>23 subjects and one big project. Go at your own pace, and move on when you can do what a subject lists.</p>
        {next ? (
          <a className="button primary" href={`#lesson-${next.id}`}>
            {started ? "Continue" : "Start"}: {next.title}
          </a>
        ) : (
          <p>You finished every lesson that is written so far.</p>
        )}
        <Meter done={done} total={lessons.length} what="lessons done" />
      </div>

      <svg className="map" viewBox={`0 0 1100 ${HEIGHT}`} role="img" aria-label="Course map with 24 stops: 10 for Python, 4 for FastAPI, 9 for AI tools, and the big project. The list below has the same stops.">
        {modules.slice(0, -1).map((module, i) => (
          <path key={module.n} className={`track ${module.line}`} d={track(i)} />
        ))}
        {modules.map((module, i) => {
          const { x, y } = position(i);
          const here = next?.module === module.n;
          const detail = here ? "You are here" : module.written ? `${module.lessons.length} lessons` : "Outline";
          return (
            <a key={module.n} href={`#subject-${module.n}`} tabIndex={-1} className={module.written ? "" : "closed"}>
              {here && <circle className="here" cx={x} cy={y} r="25" />}
              <circle className={`stop ${module.line} ${moduleComplete(module, progress) ? "complete" : ""}`} cx={x} cy={y} r="14" />
              <text {...label(i)} y={y + 46} className="name">{module.short}</text>
              <text {...label(i)} y={y + 66} className="detail">{detail}</text>
            </a>
          );
        })}
      </svg>

      <div className="lines">
        {lines.map(({ id, name }) => <Line key={id} id={id} name={name} progress={progress} here={next?.module} />)}
      </div>
    </div>
  );
}

export function Meter({ done, total, what }: { done: number; total: number; what: string }) {
  return (
    <div className="meter">
      <progress value={done} max={total} aria-label={what} />
      <span>{done} of {total} {what}</span>
    </div>
  );
}

function Line({ id, name, progress, here }: { id: LineId; name: string; progress: Progress; here?: number }) {
  const stops = modules.filter((module) => module.line === id);
  return (
    <section className={`line ${id}`}>
      <h2>{name}</h2>
      <ol>
        {stops.map((module) => {
          const finished = module.lessons.filter((lesson) => lessonProgress(lesson, progress).complete).length;
          return (
            <li key={module.n} className={moduleComplete(module, progress) ? "complete" : ""}>
              <h3>
                <a href={`#subject-${module.n}`}>{module.n < 24 && `${module.n}. `}{module.title}</a>
                {here === module.n && <span className="you">You are here</span>}
              </h3>
              <p>{module.goal}</p>
              <p className="when">{module.written ? `${finished} of ${module.lessons.length} lessons done` : "Outline only. Lessons are not written yet."}</p>
            </li>
          );
        })}
        {id === "python" && (
          <li className={problems.every((problem) => problem.id in progress.solved) ? "complete" : ""}>
            <h3><a href="#leetcode">LeetCode list</a></h3>
            <p>Practise Python on {problems.length} problems</p>
            <p className="when">{problems.filter((problem) => problem.id in progress.solved).length} of {problems.length} solved</p>
          </li>
        )}
      </ol>
    </section>
  );
}
