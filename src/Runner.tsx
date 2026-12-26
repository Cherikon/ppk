import { useEffect, useRef, useState } from "react";
import { db, draft, saveDraft } from "./core";
import { fresh, points, step, jump } from "./chase";
import { paint, preload, type Mode } from "./runnerArt";
const lines = [
  "Ну ё-моё, опять 1368 год.",
  "Инквизиция одержала сомнительную победу.",
  "Ведьма временно недоступна.",
  "Попытка исторического реванша провалена.",
];
export function Runner() {
  const [saved] = useState(() => draft<ReturnType<typeof fresh>>("chase"));
  const ref = useRef<HTMLCanvasElement>(null),
    world = useRef(saved ?? fresh());
  const [art, ready] = useState<Awaited<ReturnType<typeof preload>>>(),
    [mode, set] = useState<Mode>(saved ? "pause" : "start"),
    [failed, fail] = useState(false),
    [attempt, retry] = useState(0);
  const [score, count] = useState(saved ? points(saved) : 0),
    [shield, tick] = useState(Math.ceil(saved?.shield ?? 0));
  useEffect(() => {
    let active = true;
    preload()
      .then((a) => {
        if (active) ready(a);
      })
      .catch(() => {
        if (active) fail(true);
      });
    return () => {
      active = false;
    };
  }, [attempt]);
  useEffect(() => {
    const c = ref.current?.getContext("2d");
    if (!art || !c) return;
    const w = world.current;
    c.setTransform(3, 0, 0, 3, 0, 0);
    c.imageSmoothingQuality = "high";
    let frame = 0,
      last = performance.now(),
      clock = 0;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let lost = false;
    function checkpoint() {
      if (!lost && w.seconds > 0 && mode !== "lost") saveDraft("chase", w);
    }
    function pause() {
      if (
        (document.hidden || document.querySelector("dialog[open]")) &&
        mode === "go"
      ) {
        checkpoint();
        cancelAnimationFrame(frame);
        set("pause");
      }
    }
    function key(e: KeyboardEvent) {
      if (e.code === "Space" && mode === "go") {
        e.preventDefault();
        if (!e.repeat) jump(w);
      }
    }
    const draw = (now: number) => {
      let dt = Math.max(0, Math.min(0.2, (now - last) / 1000));
      last = now;
      clock += dt;
      if (mode === "go") {
        let alive = true;
        while (dt > 0 && alive) {
          const delta = Math.min(dt, 1 / 120);
          alive = step(w, delta);
          dt -= delta;
        }
        count(points(w));
        if (w.seconds >= 60 && !db.get("chase60")) db.set("chase60", 1);
        tick(Math.ceil(w.shield));
        if (!alive) {
          lost = true;
          saveDraft("chase");
          db.set("best", Math.max(db.get("best"), points(w)));
          set("lost");
          return;
        }
      }
      paint(c, art, w, mode, clock);
      if (mode === "go" || (mode !== "pause" && !still))
        frame = requestAnimationFrame(draw);
    };
    draw(last);
    window.addEventListener("pagehide", checkpoint);
    document.addEventListener("visibilitychange", pause);
    document.addEventListener("focusin", pause);
    window.addEventListener("keydown", key);
    return () => {
      checkpoint();
      window.removeEventListener("pagehide", checkpoint);
      cancelAnimationFrame(frame);
      document.removeEventListener("visibilitychange", pause);
      document.removeEventListener("focusin", pause);
      window.removeEventListener("keydown", key);
    };
  }, [mode, art]);
  if (failed)
    return (
      <>
        <p>Лес не загрузился. Проверь соединение.</p>
        <button
          onClick={() => {
            fail(false);
            retry(attempt + 1);
          }}
        >
          Повторить
        </button>
      </>
    );
  if (!art) return <p role="status">Загружаем лес…</p>;
  return (
    <>
      <p>
        Очки {score} · Рекорд {db.get("best")}
        {shield > 0 && mode !== "lost" && " · Щит " + shield + " с"}
      </p>
      <small>
        {db.get("chase60")
          ? "Минута в побеге ✓"
          : "До подарка · " + Math.floor(world.current.seconds) + " / 60 с"}
      </small>
      <div style={{ marginInline: -14 }}>
        <canvas
          ref={ref}
          width={1080}
          height={708}
          aria-label="Прыжок Кей"
          onPointerDown={() => {
            if (mode === "go") jump(world.current);
          }}
        />
      </div>
      {mode === "lost" ? (
        <p>{lines[score % 4]}</p>
      ) : (
        <p>
          Тап по лесу или пробел — прыжок.
          <br />
          Кружка +15 · Кристалл +25
          <br />
          Зелье даёт щит на 5 секунд.
        </p>
      )}
      <button
        onClick={() => {
          if (mode === "go") return set("pause");
          if (mode !== "pause") {
            world.current = fresh();
            count(0);
            tick(0);
          }
          set("go");
        }}
      >
        {mode === "go"
          ? "Пауза"
          : mode === "pause"
            ? "Продолжить"
            : mode === "lost"
              ? "Ещё раз"
              : "Бежать"}
      </button>
    </>
  );
}
