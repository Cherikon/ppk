import { useState } from "react";
import { puzzles } from "./art";
import { db, shuffle, solved, draft, saveDraft } from "./core";
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
export default function Puzzle({ d }: { d: number }) {
  const [resume] = useState(() =>
    draft<{ pieces: number[]; moves: number }>("puzzle" + d),
  );
  const [a, set] = useState(() => {
    if (resume?.pieces?.length === 9) return resume.pieces;
    let b = shuffle(range(9));
    while (solved(b)) b = shuffle(b);
    return b;
  });
  const [sel, pick] = useState(-1),
    [moves, count] = useState(resume?.moves ?? 0),
    [peek, view] = useState(false);
  function swap(i: number) {
    if (sel < 0) return pick(i);
    pick(-1);
    if (i === sel) return;
    const b = [...a];
    [b[i], b[sel]] = [b[sel], b[i]];
    saveDraft(
      "puzzle" + d,
      solved(b) ? undefined : { pieces: b, moves: moves + 1 },
    );
    set(b);
    count(moves + 1);
    if (solved(b)) db.set("puzzle" + d, 1);
  }
  return (
    <>
      <p>
        {solved(a)
          ? "Ебальце в сборе! Можно выходить в люди."
          : "Коснись двух кусочков для обмена"}{" "}
        · {moves} ход.
      </p>
      <div className="grid puzzle">
        {(peek ? range(9) : a).map((v, i) => (
          <button
            aria-label={"Кусочек " + (i + 1)}
            disabled={peek || solved(a)}
            key={i}
            style={{
              backgroundImage: "url(" + puzzles[d] + ")",
              backgroundPosition:
                (v % 3) * 50 + "% " + Math.floor(v / 3) * 50 + "%",
              outline: sel === i ? "4px solid gold" : "",
            }}
            onClick={() => swap(i)}
          />
        ))}
      </div>
      <button onClick={() => view(!peek)}>
        {peek ? "Вернуться" : "Оригинал"}
      </button>
    </>
  );
}
