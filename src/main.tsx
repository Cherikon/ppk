import {
  useEffect,
  useState,
  lazy,
  Suspense,
  memo,
  useSyncExternalStore,
} from "react";
import { createRoot } from "react-dom/client";
import { HashRouter, Link, useLocation } from "react-router-dom";
import { ThemeProvider, Global } from "@emotion/react";
import styled from "@emotion/styled";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import {
  Mail,
  Gift,
  Layers as CardIcon,
  Music,
  Smile,
  FolderLock,
  ChevronRight,
  Lock,
  House,
  Gamepad2,
  CassetteTape,
  Cloud,
  Check,
  Puzzle,
  Flame,
  Mic,
  GraduationCap,
  Copy,
  ArrowLeft,
} from "lucide-react";
import { config as c } from "./config/app.config";
import { day, db, subscribe, snapshot } from "./core";
import { useSchedule, useWarmDay, useOffline } from "./runtime";
import {
  Safety,
  Welcome,
  StorageWarning,
  completedDays,
  DayMark,
  Resume,
  remember,
} from "./Extras";
import { Celebrations, useJokes } from "./Celebrate";
import { labels, subtitles } from "./content";
const Daily = lazy(() => import("./Daily").then((m) => ({ default: m.Daily })));
import { names, Game } from "./Games";
import { Reward } from "./Reward";
import "./style.css";
const Horror = lazy(() => import("./Horror"));
const winter = { ink: "#fff5ed", bg: "#291930" },
  tape = { ink: "#c0bbb1", bg: "#090909" };
const Shell = styled.main({
  margin: "auto",
  maxWidth: 510,
  padding:
    "max(18px,env(safe-area-inset-top)) 16px calc(112px + env(safe-area-inset-bottom))",
});
const icons = [Mail, CardIcon, Gift, Music, Smile, FolderLock],
  gamesIcons = [Puzzle, Flame, Mic, GraduationCap, Copy];
const Snow = memo(function Snow() {
  return (
    <div className="snow" aria-hidden="true">
      {Array.from({ length: 24 }, (_, i) => (
        <i
          key={i}
          style={{
            left: ((i * 37) % 100) + "%",
            animationDuration: 8 + (i % 10) + "s",
            animationDelay: -i + "s",
          }}
        />
      ))}
    </div>
  );
});
function App() {
  useSyncExternalStore(subscribe, snapshot);
  const { reply, summon, locked } = useJokes();
  const [previewHoliday, holiday] = useState(false);
  const now = useSchedule(),
    scheduled = day(new Date(now), c.start);
  const { pathname: path } = useLocation();
  const [, page, id] = path.split("/"),
    games = page === "games",
    dark = page === "tape",
    home = path === "/";
  const offline = useOffline(home && !reply);
  const [demo, preview] = useState(c.preview),
    [all, unlock] = useState(c.unlockAll);
  const raw = c.demo && demo !== -1 ? demo : scheduled,
    today = Math.max(1, Math.min(c.duration, raw)),
    limit = all ? c.duration : today;
  const [selected, select] = useState(0),
    d = Math.min(selected || today, limit) - 1;
  // Follow the new day on the calendar without interrupting an active game.
  useEffect(() => {
    if (location.hash === "#/" || !location.hash) select(0);
  }, [today]);
  const i = Number(id),
    items = games ? names : labels,
    inside = !!items[i] && (games || page === "daily");
  useWarmDay(home && (raw >= 1 || all) ? d : -1);
  useEffect(() => {
    if (raw < 1 && !all) return;
    if (inside && !selected) select(d + 1);
    remember(path, d, limit);
  }, [path, d, limit, inside, selected, raw, all]);
  useEffect(() => {
    const visibility = () =>
      document.documentElement.classList.toggle("sleeping", document.hidden);
    visibility();
    document.addEventListener("visibilitychange", visibility);
    return () => document.removeEventListener("visibilitychange", visibility);
  }, []);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [path, d]);
  const seen = labels.filter((_, k) => db.get("daily" + d + k)).length;
  return (
    <ThemeProvider theme={dark ? tape : winter}>
      <Global
        styles={() => ({
          body: {
            backgroundColor: (dark ? tape : winter).bg,
            color: (dark ? tape : winter).ink,
          },
        })}
      />
      {!dark && (
        <>
          <div className="night" />
          <Snow />
        </>
      )}
      <Shell>
        <StorageWarning />
        <Celebrations
          unlockedDays={limit}
          completed={completedDays()}
          now={now}
          preview={previewHoliday}
          stopPreview={() => holiday(false)}
        />
        {home && reply && (
          <div role="status" key={reply.number} className="quip">
            {reply.line}
          </div>
        )}
        {home && <Welcome />}
        {c.demo && (
          <details className="demo">
            <summary>Демо</summary>
            <select
              value={demo}
              onChange={(e) => {
                preview(+e.target.value);
                select(0);
              }}
            >
              <option value={-1}>По расписанию</option>
              {Array.from({ length: 9 }, (_, j) => (
                <option key={j} value={j}>
                  {j === 0 ? "До начала" : j === 8 ? "После" : "День " + j}
                </option>
              ))}
            </select>
            <label>
              <input
                type="checkbox"
                checked={all}
                onChange={() => unlock(!all)}
              />
              Все дни
            </label>
            <button onClick={() => holiday(true)}>Новый год</button>
            <button
              onClick={() => {
                db.reset();
                location.reload();
              }}
            >
              Сброс
            </button>
          </details>
        )}
        {raw < 1 && !all ? (
          <header>
            <b>✧ Для {c.recipient} ✧</b>
            <h1>Скоро здесь случится чудо</h1>Первое письмо откроется{" "}
            {c.start.slice(0, 10).split("-").reverse().join(".")} в{" "}
            {c.start.slice(11, 16)} (GMT+5)
          </header>
        ) : dark ? (
          <Suspense fallback="Перемотка…">
            <Horror limit={limit} id={id} />
          </Suspense>
        ) : (
          <>
            <motion.div
              key={path + d}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
            >
              {home ? (
                <header className="village">
                  <Snow />
                  <b>✦　ДЛЯ {c.recipient.toUpperCase()}　✦</b>
                  <h1>
                    <button className="summon" onClick={summon}>
                      {c.title.split(" ").slice(0, 2).join(" ")}
                      <br />
                      <em>{c.title.split(" ").slice(2).join(" ")}</em>
                    </button>
                  </h1>
                  <p>{subtitles[today - 1]}</p>
                  <small>
                    День {today} из {c.duration}
                    {today === c.duration && `　·　${c.author} дома`}
                  </small>
                </header>
              ) : (
                <Link className="back" to={inside && games ? "/games" : "/"}>
                  <ArrowLeft size={18} />
                  {inside && games ? "Все игры" : "Домой"}
                </Link>
              )}
              {inside ? (
                games ? (
                  <Suspense fallback="Загружаем игру…">
                    <Game i={i} d={d} />
                  </Suspense>
                ) : (
                  <Suspense fallback="Загружаем…">
                    <Daily i={i} d={d} />
                  </Suspense>
                )
              ) : (
                <>
                  {!games && (
                    <div className="days">
                      {Array.from({ length: c.duration }, (_, j) => (
                        <button
                          key={j}
                          aria-label={
                            j >= limit
                              ? "День " + (j + 1) + " закрыт"
                              : undefined
                          }
                          className={
                            j >= limit ? "locked" : j === d ? "active" : ""
                          }
                          onClick={() =>
                            j >= limit ? locked() : select(j + 1)
                          }
                        >
                          {j >= limit ? <Lock size={15} /> : j + 1}
                          {j < limit && <DayMark d={j} />}
                        </button>
                      ))}
                    </div>
                  )}
                  {home && <Resume limit={limit} select={select} />}
                  {home && <Reward limit={limit} select={select} />}
                  <section>
                    <div className="heading">
                      <h2>
                        {games
                          ? "Мини-игры"
                          : d + 1 === today
                            ? "На сегодня"
                            : "День " + (d + 1)}
                      </h2>
                      <small>
                        {games ? "День " + (d + 1) : seen + " / 6 открыто"}
                      </small>
                    </div>
                    {items.map((name, k) => {
                      const Icon = (games ? gamesIcons : icons)[k],
                        done = db.get(
                          games
                            ? [
                                "puzzle" + d,
                                "chase60",
                                "rap:v2:" + d,
                                "m" + d,
                                [8, 12, 16].every((n) => db.get("memory" + n))
                                  ? "memory8"
                                  : "",
                              ][k]
                            : "daily" + d + k,
                        );
                      return (
                        <Link
                          className="entry"
                          key={k}
                          to={"/" + (games ? "games" : "daily") + "/" + k}
                        >
                          <span>
                            <Icon size={21} />
                          </span>
                          {name}
                          {done ? (
                            <Check size={17} />
                          ) : (
                            <ChevronRight size={17} />
                          )}
                        </Link>
                      );
                    })}
                  </section>
                  {!games && (
                    <Link className="banner" to="/games">
                      <Gamepad2 />
                      Мини-игры
                      <ChevronRight />
                    </Link>
                  )}
                  <Link className="banner horror" to="/warning">
                    <CassetteTape />
                    Кассета №1368
                    <ChevronRight />
                  </Link>
                </>
              )}
            </motion.div>
            {page === "warning" && (
              <div className="warning">
                <section>
                  <CassetteTape size={46} />
                  <h2>Кассета №1368</h2>
                  <p>
                    Дальше — мистический хоррор, тревожные образы и видеопомехи.
                  </p>
                  <Link className="btn" to="/tape">
                    Вставить кассету
                  </Link>
                  <Link className="back" to="/">
                    Вернуться домой
                  </Link>
                </section>
              </div>
            )}
            <nav>
              {["/", "/games", "/warning"].map((to, k) => {
                const Icon = [House, Gamepad2, CassetteTape][k];
                return (
                  <Link
                    key={to}
                    to={to}
                    className={
                      k === (games ? 1 : page === "warning" ? 2 : 0)
                        ? "current"
                        : ""
                    }
                  >
                    <Icon size={22} />
                    {["Главная", "Игры", "Кассета"][k]}
                  </Link>
                );
              })}
            </nav>
          </>
        )}
        {home && !reply && (
          <AnimatePresence>
            {offline && (
              <motion.div
                role="status"
                className="offline-status"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.35 }}
              >
                <Cloud size={21} strokeWidth={1.6} aria-hidden="true" />
                <span>{offline}</span>
              </motion.div>
            )}
          </AnimatePresence>
        )}
      </Shell>
    </ThemeProvider>
  );
}
createRoot(document.getElementById("root")!).render(
  <HashRouter>
    <MotionConfig reducedMotion="user">
      <Safety>
        <App />
      </Safety>
    </MotionConfig>
  </HashRouter>,
);
