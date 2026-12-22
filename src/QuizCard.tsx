import { useState } from "react";
import { block, inline, type Quiz } from "./content";
import { Code } from "./Code";
import { answerInLesson, answerInReview, getProgress } from "./progress";

type Props = { quiz: Quiz; mode: "lesson" | "review"; onNext?: () => void };

export function QuizCard({ quiz, mode, onNext }: Props) {
  const answered = mode === "lesson" && getProgress().answers[quiz.id]?.right;
  const [tried, setTried] = useState<number[]>(() => (answered ? [quiz.options.findIndex(({ right }) => right)] : []));
  const solved = tried.some((i) => quiz.options[i]!.right);

  const choose = (index: number) => {
    const { right } = quiz.options[index]!;
    // In the review only the first try counts.
    if (mode === "lesson") answerInLesson(quiz.id, right);
    else if (tried.length === 0) answerInReview(quiz.id, right);
    setTried([...tried, index]);
  };

  return (
    <section className="card quiz">
      <div className="prose question" dangerouslySetInnerHTML={block(quiz.question)} />
      {quiz.code && <Code code={quiz.code} lang="python" />}
      <div className="options">
        {quiz.options.map(({ text, right }, i) => {
          const isTried = tried.includes(i);
          const mark = isTried ? (right ? "ok" : "fail") : "";
          return (
            <button key={text} className={mark} disabled={solved || isTried} onClick={() => choose(i)}>
              <span dangerouslySetInnerHTML={inline(text)} />
              {isTried && <span className="verdict">{right ? "Right" : "No"}</span>}
            </button>
          );
        })}
      </div>
      <div role="status">
        {solved ? (
          <div className="prose" dangerouslySetInnerHTML={block(quiz.why)} />
        ) : (
          tried.length > 0 && <p>Try again. This question will come back in Review tomorrow.</p>
        )}
      </div>
      {solved && onNext && <button className="button primary" onClick={onNext}>Next question</button>}
    </section>
  );
}
