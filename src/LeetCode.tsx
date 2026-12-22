import { useState } from "react";
import { Meter } from "./CourseMap";
import { problemGroups, problems, type Level, type Problem } from "./plan";
import { setNote, setSolved, useProgress } from "./progress";

const levels: Level[] = ["easy", "medium", "hard"];

export function LeetCode() {
  const { solved } = useProgress();
  const [level, setLevel] = useState<Level | "all">("all");
  const [openOnly, setOpenOnly] = useState(false);
  const next = problems.find(({ id }) => !(id in solved));
  const groups = problemGroups
    .map((group) => ({
      ...group,
      shown: group.problems.filter((problem) => (level === "all" || problem.level === level) && !(openOnly && problem.id in solved)),
    }))
    .filter((group) => group.shown.length > 0);

  return (
    <div className="page python">
      <h1>LeetCode list</h1>
      <p>Work through these {problems.length} problems after Part 1, from top to bottom. Tick a problem when your solution is accepted, and note what you want to remember.</p>
      {next ? (
        <a className="button primary" href={next.url} target="_blank" rel="noreferrer">Next: {next.id}. {next.title}</a>
      ) : (
        <p>You solved every problem on the list.</p>
      )}
      <Meter done={problems.filter(({ id }) => id in solved).length} total={problems.length} what="solved" />

      <div className="filters">
        <label>
          Level{" "}
          <select value={level} onChange={({ target }) => setLevel(target.value as Level | "all")}>
            <option value="all">All levels</option>
            {levels.map((name) => <option key={name} value={name}>{name[0]!.toUpperCase() + name.slice(1)}</option>)}
          </select>
        </label>
        <label>
          <input type="checkbox" checked={openOnly} onChange={({ target }) => setOpenOnly(target.checked)} /> Hide solved
        </label>
      </div>

      {groups.length === 0 && <p role="status">No problem matches these filters.</p>}
      {groups.map((group) => (
        <section key={group.name} className="group">
          <h2>
            {group.name} <span>{group.problems.filter(({ id }) => id in solved).length} of {group.problems.length}</span>
          </h2>
          <div className="prose" dangerouslySetInnerHTML={{ __html: group.tip }} />
          <ul>{group.shown.map((problem) => <Row key={problem.id} problem={problem} />)}</ul>
        </section>
      ))}
    </div>
  );
}

function Row({ problem: { id, title, url, level } }: { problem: Problem }) {
  const progress = useProgress();
  const note = progress.notes[id] ?? "";
  const [editing, setEditing] = useState(false);
  return (
    <li>
      <div className="problem">
        <input type="checkbox" aria-label={`Solved: ${title}`} checked={id in progress.solved} onChange={({ target }) => setSolved(id, target.checked)} />
        <a href={url} target="_blank" rel="noreferrer">{id}. {title}</a>
        <span className={`level ${level}`}>{level}</span>
        <button className="quiet" aria-expanded={editing} aria-label={`Note for ${title}`} onClick={() => setEditing(!editing)}>
          {editing ? "Close" : note ? "Edit note" : "Add note"}
        </button>
      </div>
      {editing ? (
        <textarea aria-label={`Your note for ${title}`} rows={4} autoFocus value={note} onChange={({ target }) => setNote(id, target.value)} />
      ) : (
        note && <p className="saved-note">{note}</p>
      )}
    </li>
  );
}
