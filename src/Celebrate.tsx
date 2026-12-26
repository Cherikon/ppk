import { useEffect, useRef, useState, type CSSProperties } from "react";
import { X, PartyPopper, Sparkles } from "lucide-react";
import { config } from "./config/app.config";
import { db } from "./core";
import {
  newYearMessage,
  dayMessages,
  lockedReplies,
  titleReplies,
} from "./celebrations";
import "./celebrate.css";

const midnight = Date.parse("2027-01-01T00:00:00+05:00");
export function useJokes() {
  const [reply, show] = useState<{ line: string; number: number }>();
  const taps = useRef({ count: 0, last: 0 });
  useEffect(() => {
    if (!reply) return;
    const t = setTimeout(() => show(undefined), 3000);
    return () => clearTimeout(t);
  }, [reply]);
  function choose(list: string[]) {
    const choices = list.filter((x) => x !== reply?.line);
    show({
      line: choices[Math.floor(Math.random() * choices.length)],
      number: (reply?.number ?? 0) + 1,
    });
  }
  function summon() {
    const now = performance.now();
    const t = taps.current;
    t.count = now - t.last > 1500 ? 1 : t.count + 1;
    t.last = now;
    if (t.count === 5) {
      t.count = 0;
      choose(titleReplies);
    }
  }
  return { summon, locked: () => choose(lockedReplies), reply };
}
function Burst({ fireworks }: { fireworks: boolean }) {
  return (
    <div aria-hidden className={fireworks ? "bursts fireworks" : "bursts"}>
      {Array.from({ length: fireworks ? 5 : 3 }, (_, n) => (
        <span key={n}>
          {Array.from({ length: 18 }, (_, i) => (
            <i
              key={i}
              style={
                {
                  "--angle": i * 20 + "deg",
                  "--radius": (i % 2 ? 53 : 84) + "px",
                } as CSSProperties
              }
            />
          ))}
        </span>
      ))}
    </div>
  );
}
function remaining(day: number, now: number) {
  const minutes = Math.ceil(
    (Date.parse(config.start) + day * 86400000 - now) / 60000,
  );
  if (day === config.duration || minutes <= 0) return "";
  return (
    "До новых заданий " +
    (minutes >= 60 ? Math.floor(minutes / 60) + " ч " : "") +
    (minutes % 60) +
    " мин"
  );
}
function Card({
  day,
  now,
  close,
}: {
  day: number;
  now: number;
  close: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const holiday = day === 0;
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className="celebration"
      aria-labelledby="cheers-title"
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
    >
      <Burst fireworks={holiday} />
      <div className="letter">
        <button
          className="dismiss"
          aria-label="Закрыть поздравление"
          onClick={close}
        >
          <X size={20} />
        </button>
        {holiday ? <Sparkles size={32} /> : <PartyPopper size={32} />}
        <small>{holiday ? "1 ЯНВАРЯ 2027" : "10 ИЗ 10 ЗАДАНИЙ"}</small>
        <h2 id="cheers-title">
          {holiday ? newYearMessage[0] : "День " + day + " закрыт!"}
        </h2>
        {holiday ? (
          newYearMessage.slice(1).map((line) => <p key={line}>{line}</p>)
        ) : (
          <>
            <p>{dayMessages[day - 1]}</p>
            {remaining(day, now) && <strong>{remaining(day, now)}</strong>}
          </>
        )}
        <button className="ack" onClick={close}>
          {holiday ? "С Новым годом, Сега!" : "Ура!"}
        </button>
      </div>
    </dialog>
  );
}
export function Celebrations({
  completed,
  now,
  preview,
  stopPreview,
}: {
  completed: boolean[];
  now: number;
  preview: boolean;
  stopPreview: () => void;
}) {
  const prev = useRef(completed);
  const [queue, set] = useState<number[]>([]);
  useEffect(() => {
    const added = completed.flatMap((done, i) =>
      done && !prev.current[i] ? [i + 1] : [],
    );
    prev.current = completed;
    if (added.length && !document.hidden) set((q) => [...q, ...added]);
  }, [completed]);
  const holiday =
    preview ||
    (now >= midnight && now < midnight + 86400000 && !db.get("newYear2027"));
  const day = holiday ? 0 : queue[0];
  if (day === undefined) return null;
  return (
    <Card
      key={day}
      day={day}
      now={now}
      close={() => {
        if (preview) stopPreview();
        else if (holiday) db.set("newYear2027", 1);
        else set((q) => q.slice(1));
      }}
    />
  );
}
