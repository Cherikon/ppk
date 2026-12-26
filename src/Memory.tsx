import { useEffect, useState, useRef } from "react";
import { cards } from "./art";
import { db, shuffle, matches, draft, saveDraft } from "./core";
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
export default function Memory({ n }: { n: number }) {
  const key = "memory" + n;
  const [resume] = useState(() =>
    draft<{ deck: number[]; done: number[]; moves: number; time: number }>(key),
  );
  const [deck] = useState(
      () => resume?.deck ?? shuffle([...range(n / 2), ...range(n / 2)]),
    ),
    [up, set] = useState<number[]>([]),
    [done, save] = useState<number[]>(resume?.done ?? []),
    [moves, count] = useState(resume?.moves ?? 0),
    [time, tick] = useState(resume?.time ?? 0);
  const win = done.length === n;
  const seconds = useRef(time);
  useEffect(() => {
    if (win) return;
    let timer = 0,
      elapsed = (resume?.time ?? 0) * 1000,
      start = performance.now();
    function visibility() {
      clearInterval(timer);
      if (document.hidden) {
        elapsed += performance.now() - start;
        return;
      }
      start = performance.now();
      timer = window.setInterval(() => {
        seconds.current = Math.floor(
          (elapsed + performance.now() - start) / 1000,
        );
        tick(seconds.current);
      }, 1000);
    }
    visibility();
    document.addEventListener("visibilitychange", visibility);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, [win, resume]);
  useEffect(() => {
    if (win) return;
    function checkpoint() {
      saveDraft(key, { deck, done, moves, time: seconds.current });
    }
    checkpoint();
    window.addEventListener("pagehide", checkpoint);
    document.addEventListener("visibilitychange", checkpoint);
    return () => {
      window.removeEventListener("pagehide", checkpoint);
      document.removeEventListener("visibilitychange", checkpoint);
    };
  }, [key, deck, done, moves, win]);
  useEffect(() => {
    if (up.length === 2) {
      const id = setTimeout(() => set([]), 800);
      return () => clearTimeout(id);
    }
  }, [up]);
  function flip(i: number) {
    if (up.length === 2 || done.includes(i) || up.includes(i)) return;
    if (!up.length) return set([i]);
    count(moves + 1);
    if (matches(deck[i], deck[up[0]])) {
      save([...done, ...up, i]);
      set([]);
      if (done.length + 2 === n) {
        saveDraft(key);
        const t = time + 1;
        tick(t);
        if (!db.get(key) || db.get(key) > t) db.set(key, t);
      }
    } else set([...up, i]);
  }
  return (
    <>
      <p>
        {win ? "Все пары найдены! " : ""}
        {time} с · Попытки {moves} · Рекорд {db.get(key) || "—"} с
      </p>
      <div className="grid">
        {deck.map((v, i) => (
          <button
            aria-label={"Карта " + (i + 1)}
            key={i}
            onClick={() => flip(i)}
          >
            {up.includes(i) || done.includes(i) ? <img src={cards[v]} /> : "✦"}
          </button>
        ))}
      </div>
    </>
  );
}
