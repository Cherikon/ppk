import { useState } from "react";
import { Link } from "react-router-dom";
import { Gift, Check, Lock, ChevronRight, Copy } from "lucide-react";
import { motion } from "framer-motion";
import { labels } from "./content";
import { names } from "./Games";
import { db } from "./core";
import "./reward.css";

const code = "Печенег-1368";
const days = Array.from({ length: 7 }, (_, i) => i);
const sizes = [8, 12, 16];
export function tasks(limit: number) {
  function group(title: string, keys: string[], path: string, daily = true) {
    const next = keys.findIndex((k) => !db.get(k));
    const done = keys.filter((k) => db.get(k)).length;
    const locked = daily && next >= limit;
    return {
      keys,
      title,
      done,
      total: keys.length,
      next,
      locked,
      daily,
      path,
      hint:
        next < 0
          ? ""
          : daily
            ? "День " + (next + 1)
            : keys.length === 3
              ? sizes[next] + " карт"
              : "60 секунд",
    };
  }
  return [
    ...labels.map((title, i) =>
      group(
        title,
        days.map((d) => "daily" + d + i),
        "/daily/" + i,
      ),
    ),
    group(
      names[0],
      days.map((d) => "puzzle" + d),
      "/games/0",
    ),
    group(names[1], ["chase60"], "/games/1", false),
    group(
      names[2],
      days.map((d) => "rap:v2:" + d),
      "/games/2",
    ),
    group(
      names[3],
      days.map((d) => "m" + d),
      "/games/3",
    ),
    group(
      names[4],
      sizes.map((n) => "memory" + n),
      "/games/4",
      false,
    ),
    group(
      "Кассета №1368",
      days.map((d) => "read" + (d + 1)),
      "/warning",
    ),
  ];
}
function caption(p: number) {
  if (p === 100)
    return "Ты прошла всё. Теперь настало время Сеге отвечать за свои слова.";
  if (p >= 90) return "Блять, она действительно это сделает.";
  if (p >= 75) return "Сега уже начинает переживать за свой бюджет.";
  if (p >= 50) return "Половина пути пройдена, маленькая наёмница.";
  if (p >= 25) return "Ого, а ты действительно хочешь подарок.";
  return "Сега что-то замышляет…";
}
export function Reward({
  limit,
  select,
}: {
  limit: number;
  select: (d: number) => void;
}) {
  const rows = tasks(limit);
  const done = rows.reduce((s, r) => s + r.done, 0);
  const total = rows.reduce((s, r) => s + r.total, 0);
  const percent = Math.floor((100 * done) / total);
  const ready = done === total;
  const [copied, status] = useState("");
  return (
    <details className="reward">
      <summary>
        <motion.span
          key={done}
          initial={{ rotate: -10 }}
          animate={{ rotate: [-10, 10, -6, 0] }}
          className="parcel"
        >
          <Gift size={27} />
        </motion.span>
        <span>
          <strong>{ready ? "Открыть подарок" : "Секретный подарок"}</strong>
          <progress value={done} max={total} aria-label="Прогресс подарка" />
          <small>
            {done} из {total} · {ready ? "Забрать подарок" : "Список заданий"}
          </small>
        </span>
        <b>{percent}%</b>
        <ChevronRight size={17} />
        <span className="caption">{caption(percent)}</span>
      </summary>
      {ready ? (
        <div className="unwrap">
          <div aria-hidden="true" className="confetti">
            {Array.from({ length: 24 }, (_, i) => (
              <i
                key={i}
                style={{
                  left: ((i * 37) % 100) + "%",
                  animationDelay: (i % 7) * 0.08 + "s",
                }}
              />
            ))}
          </div>
          <h3>Для Её Высочества ППК</h3>
          <p>
            Сега всегда знал, что ты невероятно целеустремлённая. Хотя, может,
            ты просто очень хотела подарок.
          </p>
          <p>
            Сам он ставит на целеустремлённость. Но спорить с ведьмой он больше
            не рискует. Особенно после 1368 года.
          </p>
          <p>
            Отправь Сеге кодовое слово в Telegram, и он вышлет тебе подарок.
          </p>
          <strong>{code}</strong>
          <button
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(code);
                status("Скопировано ✓");
              } catch {
                status("Выдели слово и скопируй вручную");
              }
            }}
          >
            <Copy size={16} />{" "}
            <span aria-live="polite">{copied || "Скопировать слово"}</span>
          </button>
        </div>
      ) : (
        <div className="checklist">
          <p>
            Выполни все задания за неделю. Пропущенное можно наверстать. В
            викторинах достаточно ответить на все вопросы.
          </p>
          {rows.map((r) => {
            const content = (
              <>
                <span>
                  {r.title}
                  {r.hint && <small>{r.hint}</small>}
                </span>
                <small>
                  {r.done}/{r.total}
                </small>
              </>
            );
            return r.next < 0 || r.locked ? (
              <div key={r.path}>
                {content}
                {r.locked ? <Lock size={16} /> : <Check size={16} />}
              </div>
            ) : (
              <Link
                key={r.path}
                to={r.path}
                onClick={() => {
                  if (r.daily) select(r.next + 1);
                }}
              >
                {content}
                <ChevronRight size={16} />
              </Link>
            );
          })}
          <p>Прогресс хранится в этом браузере. Заходи с того же устройства.</p>
        </div>
      )}
    </details>
  );
}
