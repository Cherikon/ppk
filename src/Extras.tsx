import { Component, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { Share, PlusSquare, Play, Check } from "lucide-react";
import { db, unavailable } from "./core";
import { tasks } from "./Reward";

export class Safety extends Component<{ children: ReactNode }> {
  state = { broken: false };
  static getDerivedStateFromError() {
    return { broken: true };
  }
  render() {
    if (!this.state.broken) return this.props.children;
    return (
      <main className="rescue">
        <h1>Ой, что-то пошло по пизде.</h1>
        <p>Сега, конечно, талантливый программист, но не настолько.</p>
        <button onClick={() => location.reload()}>Попробовать ещё раз</button>
        <a
          className="btn"
          href="./"
          onClick={(e) => {
            e.preventDefault();
            location.hash = "/";
            location.reload();
          }}
        >
          Вернуться домой
        </a>
      </main>
    );
  }
}
export function Welcome() {
  const [help, set] = useState(false);
  const installed =
    matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone;
  if (installed || db.get("welcome")) return null;
  return (
    <aside className="welcome">
      <img src="./princess-180.png" alt="" width={54} height={54} />
      <h2>Кей, привет!</h2>
      <p>
        Можно играть прямо в Safari или добавить подарок на экран «Домой» и
        открывать его как приложение.
      </p>
      <p>
        Выбери один способ до начала игры. В Safari и в приложении прогресс
        хранится отдельно.
      </p>
      <button
        className="primary"
        aria-expanded={help}
        onClick={() => set(!help)}
      >
        Как установить на iPhone
      </button>
      {help && (
        <div className="steps">
          <p>
            <Share size={18} /> В Safari нажми «Поделиться». Если кнопки нет,
            открой меню страницы.
          </p>
          <p>
            <PlusSquare size={18} /> Выбери «На экран „Домой“». Если есть
            переключатель «Открывать как веб-приложение», включи его.
          </p>
          <p>Нажми «Добавить» и заходи через иконку с принцессой.</p>
        </div>
      )}
      <button onClick={() => db.set("welcome", 1)}>
        Продолжить в браузере
      </button>
    </aside>
  );
}
const groups = tasks(7);
const daily = groups.filter((g) => g.daily);
function completedTasks(d: number) {
  return daily.filter((g) => db.get(g.keys[d])).length;
}
export function DayMark({ d }: { d: number }) {
  const n = completedTasks(d);
  return n === daily.length ? (
    <Check aria-label="Все задания дня выполнены" className="mark" size={14} />
  ) : n ? (
    <span className="partial" aria-label="День начат" />
  ) : null;
}
export function completedDays() {
  const completed = daily[0].keys.map(
    (_, d) => completedTasks(d) === daily.length,
  );
  return completed;
}
export function StorageWarning() {
  return (
    <>
      {unavailable && (
        <div className="nosave" role="alert">
          Не получается сохранить прогресс. Проверь, разрешено ли хранение
          данных сайта и есть ли место на устройстве.
        </div>
      )}
    </>
  );
}
export function Resume({
  limit,
  select,
}: {
  limit: number;
  select: (d: number) => void;
}) {
  const row = tasks(limit)[db.get("continueRow") - 1];
  const day = db.get("continueDay");
  if (!row || day < 1 || day > limit) return null;
  const completed = row.daily ? db.get(row.keys[day - 1]) : row.next < 0;
  if (completed) return null;
  const chapter = row.path === "/warning";
  return (
    <Link
      className="resume"
      onClick={() => select(day)}
      to={chapter ? "/tape/" + day : row.path}
    >
      <Play size={16} /> Продолжить · {row.title}
      {row.daily ? " · " + day : ""}
    </Link>
  );
}
export function remember(path: string, d: number, limit: number) {
  const chapter = path.match(/^\/tape\/([1-7])$/);
  const index = groups.findIndex(
    (row) => row.path === (chapter ? "/warning" : path),
  );
  const day = chapter ? Number(chapter[1]) : d + 1;
  if (index < 0 || path === "/warning" || day > limit) return;
  db.set("continueDay", day);
  db.set("continueRow", index + 1);
}
