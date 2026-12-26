import { lazy, useState, useEffect } from "react";
import { db, saveDraft } from "./core";
const Puzzle = lazy(() => import("./Puzzle"));
const Memory = lazy(() => import("./Memory"));
const Runner = lazy(() =>
  import("./Runner").then((m) => ({ default: m.Runner })),
);
const RapQuiz = lazy(() =>
  import("./RapQuiz").then((m) => ({ default: m.RapQuiz })),
);
const MemeQuiz = lazy(() => import("./MemeQuiz"));
export const names = [
  "Собери ебальце",
  "Побег от инквизитора",
  "Рэп-знаток",
  "Мемологический факультет",
  "Мемори",
];
export function Game({ d, i }: { d: number; i: number }) {
  const [run, restart] = useState(0),
    [n, size] = useState(() =>
      i === 4
        ? ([8, 12, 16].find(
            (x) => db.get("lastSize") === x && !db.get("memory" + x),
          ) ??
          [8, 12, 16].find((n) => !db.get("memory" + n)) ??
          8)
        : 8,
    );
  useEffect(() => {
    if (i === 4) db.set("lastSize", n);
  }, [i, n]);
  return (
    <section>
      <h2>{names[i]}</h2>
      <div key={run}>
        {i === 0 ? (
          <Puzzle d={d} />
        ) : i === 1 ? (
          <Runner />
        ) : i === 4 ? (
          <>
            {[8, 12, 16].map((x) => (
              <button
                key={x}
                className={n === x ? "active" : ""}
                onClick={() => {
                  db.set("lastSize", x);
                  size(x);
                }}
              >
                {x}
              </button>
            ))}
            <Memory key={n} n={n} />
          </>
        ) : i === 2 ? (
          <RapQuiz d={d} />
        ) : (
          <MemeQuiz d={d} />
        )}
      </div>
      {i !== 1 && i !== 2 && (
        <button
          onClick={() => {
            saveDraft(
              i === 0 ? "puzzle" + d : i === 3 ? "m" + d : "memory" + n,
            );
            restart(run + 1);
          }}
        >
          Заново
        </button>
      )}
    </section>
  );
}
