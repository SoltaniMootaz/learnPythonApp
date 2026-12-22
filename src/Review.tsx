import { useState } from "react";
import { quizzes } from "./content";
import { dueQuizzes, getProgress, useProgress } from "./progress";
import { QuizCard } from "./QuizCard";

export function Review() {
  const progress = useProgress();
  // Fixed when the page opens, so that answering doesn't make a question disappear.
  const [queue] = useState(() => dueQuizzes(getProgress()));
  const [index, setIndex] = useState(0);
  const current = quizzes.get(queue[index] ?? "");
  const waiting = Object.values(progress.answers).flatMap(({ due }) => due ?? []).sort();

  return (
    <div className="page">
      <h1>Review</h1>
      {current ? (
        <>
          <p>
            Question {index + 1} of {queue.length}, from <a href={`#lesson-${current.lesson.id}`}>{current.lesson.title}</a>
          </p>
          <QuizCard key={current.quiz.id} quiz={current.quiz} mode="review" onNext={() => setIndex(index + 1)} />
        </>
      ) : (
        <>
          <p>{queue.length ? "You answered every question that was due." : "Nothing is due today."}</p>
          <p>
            {waiting.length
              ? `${waiting.length} ${waiting.length === 1 ? "question is" : "questions are"} waiting. The next is due on ${new Date(`${waiting[0]}T00:00`).toLocaleDateString(undefined, { day: "numeric", month: "long" })}.`
              : "A question that you get wrong in a lesson comes back here the next day, then after 3, 7 and 14 days."}
          </p>
          <a className="button" href="#map">Back to the map</a>
        </>
      )}
    </div>
  );
}
