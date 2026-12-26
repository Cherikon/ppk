import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { db } from "./core";
import "./tape.css";
const files = import.meta.glob<string>("./story/*.txt", {
  eager: true,
  query: "?raw",
  import: "default",
});
const chapters = Object.values(files).map((s) => s.trim().split(/\r?\n\r?\n/));
function Noise() {
  return (
    <div className="noise">
      <svg width="100%" height="100%">
        <filter id="grain">
          <feTurbulence baseFrequency=".7" />
        </filter>
        <rect width="100%" height="100%" filter="url(#grain)" />
      </svg>
    </div>
  );
}
function Reader({ n, limit }: { n: number; limit: number }) {
  const key = "position" + n,
    [progress, set] = useState(0),
    [title, ...body] = chapters[n - 1];
  useEffect(() => {
    db.set("last", n);
    const y = db.get(key);
    let timer = 0,
      position = y;
    function flush() {
      clearTimeout(timer);
      db.set(key, position);
    }
    const id = requestAnimationFrame(() => {
      window.scrollTo(0, y);
      save();
    });
    function save() {
      const p = Math.min(
        1,
        scrollY /
          Math.max(
            1,
            document.documentElement.scrollHeight - innerHeight - 150,
          ),
      );
      set(Math.round(100 * p));
      position = Math.max(0, Math.round(scrollY));
      clearTimeout(timer);
      timer = window.setTimeout(flush, 250);
      if (p >= 0.99 && !db.get("read" + n)) db.set("read" + n, 1);
    }
    addEventListener("scroll", save, { passive: true });
    addEventListener("pagehide", flush);
    document.addEventListener("visibilitychange", flush);
    return () => {
      cancelAnimationFrame(id);
      removeEventListener("scroll", save);
      removeEventListener("pagehide", flush);
      document.removeEventListener("visibilitychange", flush);
      flush();
    };
  }, [n, key]);
  return (
    <div className="reader">
      <div className="bar">
        <Link to="/tape">← Записи</Link>
        {progress}%<Link to="/">Выход</Link>
      </div>
      <div className={"still still" + n}>
        <Noise />
        <strong>PLAY ▷ 00:0{n}:43</strong>
      </div>
      <small>ЗАПИСЬ 0{n}</small>
      <h2>{title}</h2>
      {body.map((p, i) => (
        <p key={i}>{p}</p>
      ))}
      <Link className="btn" to="/tape">
        К записям
      </Link>
      {n < limit && (
        <Link className="btn" to={"/tape/" + (n + 1)}>
          Дальше →
        </Link>
      )}
      <button onClick={() => scrollTo(0, 0)}>В начало</button>
    </div>
  );
}
export default function Horror({ id, limit }: { id: string; limit: number }) {
  const n = Number(id),
    last = db.get("last"),
    valid = n > 0 && n <= limit && Number.isInteger(n);
  const [intro] = useState(!valid);
  return (
    <div className="tape">
      {valid ? (
        <Reader key={n} n={n} limit={limit} />
      ) : (
        <>
          {intro && (
            <div className="intro">
              <Noise />
            </div>
          )}
          <Link className="back" to="/">
            ← Выйти
          </Link>
          <h1>КАССЕТА №1368</h1>
          <p>Некоторые вещи лучше оставить в прошлом</p>
          {last > 0 && last <= limit && (
            <Link className="btn" to={"/tape/" + last}>
              Продолжить · 0{last}
            </Link>
          )}
          <p>
            ПРОЧИТАНО{" "}
            {chapters.filter((_, i) => db.get("read" + (i + 1))).length} / 7
          </p>
          {chapters.map(([t], i) => {
            const j = i + 1;
            return j <= limit ? (
              <Link className="record" key={j} to={"/tape/" + j}>
                0{j}　{t} {db.get("read" + j) ? "✓" : "▷"}
              </Link>
            ) : (
              <div key={j} className="record">
                0{j}　Сигнал недоступен
              </div>
            );
          })}
        </>
      )}
    </div>
  );
}
