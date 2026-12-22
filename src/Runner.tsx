import { useState } from "react";
import { block, type Exercise } from "./content";
import { Code } from "./Code";
import { Editor } from "./Editor";
import { pass, update, getProgress, useProgress } from "./progress";
import { check, run, stop, useStatus, type CheckResult } from "./python";

function useRunner() {
  const [output, setOutput] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const start = async <T,>(job: (onOutput: (text: string) => void) => Promise<T>) => {
    if (busy) return;
    setBusy(true);
    setOutput(null);
    setError(null);
    try {
      return await job((text) => setOutput((before) => (before ?? "") + text));
    } catch (problem) {
      setError((problem as Error).message);
    } finally {
      setBusy(false);
    }
  };
  const runCode = (code: string) =>
    start(async (onOutput) => {
      const problem = await run(code, onOutput);
      setOutput((before) => before ?? "");
      if (problem) setError(problem);
    });
  return { output, error, busy, start, runCode, setError };
}

function RunButton({ busy, onRun }: { busy: boolean; onRun: () => void }) {
  const loading = useStatus() === "loading";
  if (!busy) return <button className="button" onClick={onRun}>Run</button>;
  if (loading) return <button className="button" disabled>Starting Python…</button>;
  return <button className="button" onClick={() => stop()}>Stop</button>;
}

function Output({ output, error }: { output: string | null; error: string | null }) {
  if (output === null && error === null) return null;
  return (
    <div className="output" role="log" aria-label="Output">
      {output && <pre>{output}</pre>}
      {error && <pre className="error">{error}</pre>}
      {output === "" && !error && <p>The code ran and printed nothing.</p>}
    </div>
  );
}

export function RunCard({ code: original }: { code: string }) {
  const [code, setCode] = useState(original);
  const [version, setVersion] = useState(0);
  const { output, error, busy, runCode } = useRunner();
  const onRun = () => runCode(code);
  return (
    <div className="card">
      <Editor key={version} code={code} label="Example code" onChange={setCode} onRun={onRun} />
      <div className="actions">
        <RunButton busy={busy} onRun={onRun} />
        {code !== original && (
          <button className="quiet" onClick={() => (setCode(original), setVersion(version + 1))}>Reset</button>
        )}
      </div>
      <Output output={output} error={error} />
    </div>
  );
}

export function ExerciseCard({ exercise }: { exercise: Exercise }) {
  const { id, title, task, starter, solution, tests, hints } = exercise;
  const progress = useProgress();
  const code = progress.drafts[id] ?? starter;
  const passed = id in progress.passed;
  const [version, setVersion] = useState(0);
  const [shownHints, setShownHints] = useState(0);
  const [showSolution, setShowSolution] = useState(false);
  const [result, setResult] = useState<CheckResult | null>(null);
  const { output, error, busy, start, runCode, setError } = useRunner();

  const setCode = (next: string) => update({ drafts: { ...getProgress().drafts, [id]: next } });
  const onRun = () => {
    setResult(null);
    return runCode(code);
  };
  const onCheck = () => {
    setResult(null);
    return start(async (onOutput) => {
      const report = await check(code, tests, onOutput);
      if (report.error) return setError(report.error);
      setResult(report);
      if (report.results.every(({ message }) => !message)) pass(id);
    });
  };
  const reset = () => {
    const { [id]: _, ...drafts } = getProgress().drafts;
    update({ drafts });
    setResult(null);
    setVersion(version + 1);
  };

  return (
    <section className="card exercise">
      <header>
        <h3>{title}</h3>
        {passed && <span className="done">Passed</span>}
      </header>
      <div className="prose" dangerouslySetInnerHTML={block(task)} />
      <Editor key={version} code={code} label={`Your code for ${title}`} onChange={setCode} onRun={onRun} />
      <div className="actions">
        <RunButton busy={busy} onRun={onRun} />
        <button className="button primary" onClick={onCheck} disabled={busy}>Check</button>
        {code !== starter && <button className="quiet" onClick={reset} disabled={busy}>Reset</button>}
        {shownHints < hints.length ? (
          <button className="quiet" onClick={() => setShownHints(shownHints + 1)}>
            {shownHints ? "Next hint" : "Hint"} ({shownHints + 1} of {hints.length})
          </button>
        ) : (
          !passed && !showSolution && <button className="quiet" onClick={() => setShowSolution(true)}>Show solution</button>
        )}
        {passed && !showSolution && <button className="quiet" onClick={() => setShowSolution(true)}>Compare with a solution</button>}
      </div>
      <Output output={output} error={error} />
      {result && <Results results={result.results} />}
      {shownHints > 0 && (
        <ol className="hints" aria-live="polite">
          {hints.slice(0, shownHints).map((hint) => <li key={hint} dangerouslySetInnerHTML={block(hint)} />)}
        </ol>
      )}
      {showSolution && (
        <div className="solution">
          <h4>One solution</h4>
          <Code code={solution} lang="python" />
        </div>
      )}
    </section>
  );
}

function Results({ results }: { results: CheckResult["results"] }) {
  const failed = results.filter(({ message }) => message).length;
  return (
    <div className="results" role="status">
      <p>{failed ? `${results.length - failed} of ${results.length} tests pass.` : `All ${results.length} tests pass.`}</p>
      <ul>
        {results.map(({ name, message }) => (
          <li key={name} className={message ? "fail" : "ok"}>
            <span className="hidden">{message ? "Failed: " : "Passed: "}</span>
            {name}
            {message && <pre>{message}</pre>}
          </li>
        ))}
      </ul>
    </div>
  );
}
