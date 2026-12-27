import { useState } from "react";
import { memes } from "./questions";
import { db, shuffle, score, draft, saveDraft } from "./core";
export default function MemeQuiz({ d }: { d: number }) {
  const key = "m" + d;
  const [resume] = useState(() =>
    draft<{ i: number; points: number; answer: string }>(key),
  );
  const [qs] = useState(() =>
    memes
      .slice(5 * d, 5 * d + 5)
      .map((q) => ({ ...q, answers: shuffle(q.answers) })),
  );
  const [i, next] = useState(resume?.i ?? 0),
    [answer, set] = useState(resume?.answer ?? ""),
    [points, count] = useState(resume?.points ?? 0);
  const q = qs[i];
  if (!q)
    return (
      <article>
        {points} из 5
        <h3>
          {
            [
              "Первокурсник мемологии",
              "Почётный дегустатор постиронии",
              "Кандидат мемологических наук",
              "Верховный академик рунетовского дурдома",
            ][points === 5 ? 3 : Math.floor(points / 2)]
          }
        </h3>
        Первый результат — {db.get(key) - 1}
      </article>
    );
  return (
    <>
      <small>Вопрос {i + 1} / 5</small>
      <img
        className="meme-frame"
        style={
          q.captionHeight && !answer
            ? { clipPath: `inset(0 0 ${q.captionHeight} 0)` }
            : undefined
        }
        key={q.id}
        alt="Подсказка к вопросу"
        src={q.src}
      />
      <h3>{q.prompt}</h3>
      {q.answers.map((a) => (
        <button
          className="option"
          disabled={!!answer}
          key={a}
          onClick={() => {
            set(a);
            const p = score(points, a, q.correct);
            count(p);
            saveDraft(key, i === 4 ? undefined : { i, answer: a, points: p });
            if (i === 4 && !db.get(key)) db.set(key, p + 1);
          }}
        >
          {a}
          {answer && a === q.correct ? " ✓" : answer === a ? " ×" : ""}
        </button>
      ))}
      {answer && (
        <>
          <p>
            {answer === q.correct ? "Верно!" : "Мимо! " + q.correct + "."}{" "}
            {q.why}
          </p>
          <button
            onClick={() => {
              if (i < 4) saveDraft(key, { i: i + 1, answer: "", points });
              next(i + 1);
              set("");
            }}
          >
            {i === 4 ? "Итоги" : "Далее"}
          </button>
        </>
      )}
    </>
  );
}
