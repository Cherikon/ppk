import { useState } from "react";
import data from "./content/rapQuiz.json";
import { db, score, shuffle, draft, saveDraft } from "./core";
const tracks = new Map(data.tracks.map((t) => [t.id, t]));
const base = import.meta.env.BASE_URL;
type Question = (typeof data.questions)[number];

function Hint({ q, answered }: { q: Question; answered: boolean }) {
  const frame = q.frameIndex ?? 0;
  return (
    <>
      <h3>{q.prompt}</h3>
      {q.lyricExcerpt && (
        <p>
          {answered
            ? q.lyricExcerpt.replace("___", q.correctWord!)
            : q.lyricExcerpt}
        </p>
      )}
      {q.type === "absurd" && <p>{q.clue}</p>}
      {q.type === "emoji" && (
        <div style={{ fontSize: "clamp(34px,10vw,50px)", marginBlock: 16 }}>
          {q.emoji}
        </div>
      )}
      {q.type === "picture" && (
        <div
          role="img"
          aria-label="Иллюстрация к названию песни"
          style={{
            width: "min(100%,240px)",
            aspectRatio: "1",
            margin: "0 auto 16px",
            borderRadius: 18,
            backgroundImage: "url(" + base + q.imageAtlasPath + ")",
            backgroundSize: "300% 300%",
            backgroundPosition:
              (frame % 3) * 50 + "% " + Math.floor(frame / 3) * 50 + "%",
          }}
        />
      )}
    </>
  );
}
export function RapQuiz({ d }: { d: number }) {
  const key = "rap:v2:" + d;
  const [round] = useState(() =>
    data.questions
      .filter((q) => q.day === d + 1)
      .map((q) => ({ ...q, choices: shuffle(q.wordOptions ?? q.options!) })),
  );
  const [resume] = useState(() =>
    draft<{ index: number; points: number; answer: string }>(key),
  );
  const [index, next] = useState(() =>
    db.get(key) ? round.length : (resume?.index ?? 0),
  );
  const [points, count] = useState(resume?.points ?? 0),
    [answer, choose] = useState(resume?.answer ?? "");
  const q = round[index];
  if (!q) {
    const result = db.get(key) - 1;
    return (
      <article>
        День {d + 1} · {result} из {round.length}
        <h3>{result > 3 ? "Микрофон твой!" : "Есть повод включить музыку"}</h3>
      </article>
    );
  }
  const track = tracks.get(q.correctTrackId)!;
  const correct = q.correctWord ?? q.correctTrackId;
  return (
    <>
      <small>
        Вопрос {index + 1} / {round.length}
      </small>
      <Hint key={q.id} q={q} answered={!!answer} />
      {q.choices.map((id) => (
        <button
          key={id}
          className="option"
          disabled={!!answer}
          onClick={() => {
            const total = score(points, id, correct);
            count(total);
            saveDraft(
              key,
              index === round.length - 1
                ? undefined
                : { index, points: total, answer: id },
            );
            choose(id);
            if (index === round.length - 1 && !db.get(key))
              db.set(key, total + 1);
          }}
        >
          {q.type === "lyric" ? id : tracks.get(id)!.title}
          {answer && id === correct ? " ✓" : answer === id ? " ×" : ""}
        </button>
      ))}
      {answer && (
        <div role="status">
          <p>
            {answer === correct ? "Верно!" : "Мимо!"}{" "}
            <strong>
              {track.artist} — {track.title}
            </strong>
          </p>
          {q.explanation && <p>{q.explanation}</p>}
          <a
            className="btn"
            href={track.listenUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            Слушать в Яндекс Музыке
          </a>
          <button
            onClick={() => {
              choose("");
              if (index < round.length - 1)
                saveDraft(key, { index: index + 1, points, answer: "" });
              next(index + 1);
            }}
          >
            {index === round.length - 1 ? "Итоги" : "Далее"}
          </button>
        </div>
      )}
    </>
  );
}
